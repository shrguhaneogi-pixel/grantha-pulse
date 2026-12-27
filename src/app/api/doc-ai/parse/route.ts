import { readFile } from "node:fs/promises";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";
import {
  formatSarvamError,
  getErrorStatus,
  getSarvamClient,
  missingKeyResponse,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const SAMPLE_PDF_PATH = path.join(
  process.cwd(),
  "public",
  "samples",
  "sample-chapter.pdf",
);

const TERMINAL_STATUSES = new Set([
  "completed",
  "partially_completed",
  "failed",
  "rejected",
]);

function extractMarkdownFromZip(zipBytes: Uint8Array): string {
  const files = unzipSync(zipBytes);
  const mdKeys = Object.keys(files).filter((key) =>
    key.toLowerCase().endsWith(".md"),
  );
  if (mdKeys.length > 0) {
    mdKeys.sort();
    return strFromU8(files[mdKeys[0]]).trim();
  }
  const htmlKeys = Object.keys(files).filter((key) =>
    key.toLowerCase().endsWith(".html"),
  );
  if (htmlKeys.length > 0) {
    const html = strFromU8(files[htmlKeys[0]]);
    return html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  return "";
}

function extractTextFromJsonResults(raw: unknown): string {
  if (typeof raw !== "object" || raw === null) return "";
  const docs = (raw as { documents?: unknown }).documents;
  if (!Array.isArray(docs)) return "";
  const chunks: string[] = [];
  for (const doc of docs) {
    const pages = (doc as { pages?: unknown }).pages;
    if (!Array.isArray(pages)) continue;
    for (const page of pages) {
      const blocks = (page as { blocks?: unknown }).blocks;
      if (!Array.isArray(blocks)) continue;
      for (const block of blocks) {
        const text = (block as { text?: unknown }).text;
        if (typeof text === "string" && text.trim()) {
          chunks.push(text.trim());
        }
      }
    }
  }
  return chunks.join("\n\n").trim();
}

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json(
      { error: "Expected multipart/form-data request" },
      { status: 400 },
    );
  }

  const useSample = String(form.get("use_sample") || "").toLowerCase() === "true";
  const uploaded = form.get("file");
  const language = String(form.get("language") || "en-IN").trim() || "en-IN";

  let fileToParse: File;
  let title = "Uploaded Document";
  try {
    if (useSample) {
      const bytes = await readFile(SAMPLE_PDF_PATH);
      fileToParse = new File([bytes], "sample-chapter.pdf", {
        type: "application/pdf",
      });
      title = "Sample Chapter PDF (Gitanjali Excerpt)";
    } else if (uploaded instanceof File && uploaded.size > 0) {
      fileToParse = uploaded;
      title = uploaded.name.replace(/\.[^.]+$/, "") || "Uploaded Document";
    } else {
      return Response.json(
        { error: "Provide a PDF/image file or set use_sample=true" },
        { status: 400 },
      );
    }
  } catch {
    return Response.json(
      { error: "Sample PDF could not be read from public/samples/" },
      { status: 500 },
    );
  }

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();

    const result = await withTelemetry(
      "Document AI",
      "sarvam-vision-v1",
      "/api/doc-ai/parse",
      language,
      async () => {
        // SDK requirement: file must be an array even for a single file.
        const startJob = await retry429(() =>
          client.docAi.parse({
            file: [fileToParse],
            language,
            output_format: "md",
            content_type: "printed",
          }),
        );
        const jobId = startJob.job_id;
        if (!jobId) throw new Error("Document AI did not return a job_id");

        const deadline = Date.now() + 45_000;
        let status = startJob.status;
        let pagesTotal: number | undefined;

        while (!TERMINAL_STATUSES.has(status) && Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          // SDK requirement: getStatus receives jobId positionally.
          const polled = await retry429(() => client.docAi.getStatus(jobId));
          status = polled.status;
          pagesTotal = polled.usage?.pages_total;
        }

        if (status === "failed" || status === "rejected") {
          throw new Error(`Document AI job ${jobId} ended with status ${status}`);
        }
        if (!TERMINAL_STATUSES.has(status)) {
          throw new Error(`Document AI job ${jobId} timed out (last status: ${status})`);
        }

        let markdown = "";
        try {
          const download = await retry429(() =>
            client.docAi.getDownloadUrl(jobId),
          );
          const zipRes = await fetch(download.url, {
            method: download.method || "GET",
            headers: download.headers,
          });
          if (!zipRes.ok) {
            throw new Error(`ZIP download returned HTTP ${zipRes.status}`);
          }
          const zipBytes = new Uint8Array(await zipRes.arrayBuffer());
          markdown = extractMarkdownFromZip(zipBytes);
        } catch (zipError) {
          if (getErrorStatus(zipError) === 402) throw zipError;
          // Fallback to JSON block results if ZIP download fails.
          const jsonRes = await retry429(() =>
            client.docAi.getResults(jobId, { format: "json" }),
          );
          markdown = extractTextFromJsonResults(jsonRes);
        }

        if (!markdown) {
          const jsonRes = await retry429(() =>
            client.docAi.getResults(jobId, { format: "json" }),
          );
          markdown = extractTextFromJsonResults(jsonRes);
        }

        if (!markdown) {
          throw new Error("Document AI completed but returned no extractable text");
        }

        return {
          markdown,
          title,
          job_id: jobId,
          status,
          pages: pagesTotal ?? 1,
        };
      },
    );

    return Response.json({ ...result.data, telemetry: result.telemetry });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Document AI parsing failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
