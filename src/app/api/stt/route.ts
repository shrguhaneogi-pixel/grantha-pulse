import {
  formatSarvamError,
  missingKeyResponse,
  normalizeSarvamLanguage,
  sarvamFetch,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid multipart form data" }, { status: 400 });
  }
  const file = form.get("audio");
  const language = String(form.get("language") || "hi-IN");
  const mode = ["transcribe", "codemix", "translate"].includes(
    String(form.get("mode")),
  )
    ? String(form.get("mode"))
    : "transcribe";
  const keytermsRaw = String(form.get("keyterms") || "[]");
  if (!(file instanceof File)) {
    return Response.json({ error: "Audio file is required" }, { status: 400 });
  }

  try {
    const result = await withTelemetry(
      "Saaras",
      "saaras:v4",
      "/api/stt",
      language,
      async () => {
        const multipart = new FormData();
        // Strip codec parameters (e.g. "audio/webm;codecs=opus" -> "audio/webm")
        // because Sarvam /speech-to-text rejects MIME strings with ";codecs=...".
        const cleanType = (file.type || "").split(";")[0].trim().toLowerCase() || "audio/webm";
        const cleanFile = new Blob([await file.arrayBuffer()], { type: cleanType });
        multipart.append("file", cleanFile, file.name || "recall.webm");
        multipart.append("model", "saaras:v4");
        multipart.append("mode", mode);
        multipart.append("language_code", normalizeSarvamLanguage(language));
        multipart.append("keyterms", keytermsRaw);
        const response = await sarvamFetch("/speech-to-text", {
          method: "POST",
          body: multipart,
        });
        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          const err = new Error(`Saaras returned ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`) as Error & { statusCode?: number };
          err.statusCode = response.status;
          throw err;
        }
        return response.json();
      },
    );
    const data = result.data as { transcript?: string; text?: string };
    return Response.json({
      transcript: data.transcript ?? data.text ?? "",
      raw: data,
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Speech transcription failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
