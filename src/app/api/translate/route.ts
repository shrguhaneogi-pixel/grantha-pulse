import type { SarvamAI } from "sarvamai";
import {
  formatSarvamError,
  getSarvamClient,
  missingKeyResponse,
  normalizeSarvamLanguage,
  readJsonObject,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAYURA_MAX_CHARS = 900;

function chunkText(input: string, maxChars = MAYURA_MAX_CHARS): string[] {
  if (input.length <= maxChars) return [input];
  const chunks: string[] = [];
  let remaining = input;
  while (remaining.length > 0) {
    if (remaining.length <= maxChars) {
      chunks.push(remaining.trim());
      break;
    }
    const slice = remaining.slice(0, maxChars);
    let splitAt = slice.lastIndexOf("\n\n");
    if (splitAt < maxChars * 0.4) splitAt = slice.lastIndexOf(". ");
    if (splitAt < maxChars * 0.4) splitAt = slice.lastIndexOf(" ");
    if (splitAt <= 0) splitAt = maxChars;
    else if (slice[splitAt] === ".") splitAt += 1;
    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }
  return chunks.filter(Boolean);
}

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const target = typeof body.target_language === "string" ? body.target_language : "hi-IN";
  const source = typeof body.source_language === "string" ? body.source_language : "en-IN";
  const mode = (["formal", "modern-colloquial", "code-mixed"].includes(String(body.mode))
    ? body.mode
    : "formal") as SarvamAI.TranslateMode;
  const outputScript = (["roman", "fully-native"].includes(String(body.output_script))
    ? body.output_script
    : undefined) as SarvamAI.TransliterateMode | undefined;
  if (!text) return Response.json({ error: "Text is required" }, { status: 400 });

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();
    const chunks = chunkText(text);
    const result = await withTelemetry(
      "Mayura",
      "mayura:v1",
      "/api/translate",
      target,
      async () => {
        const translatedChunks: string[] = [];
        for (const chunk of chunks) {
          const res = await retry429(async () =>
            client.text.translate({
              input: chunk,
              source_language_code: normalizeSarvamLanguage(source) as SarvamAI.TranslateSourceLanguage,
              target_language_code: normalizeSarvamLanguage(target) as SarvamAI.TranslateTargetLanguage,
              model: "mayura:v1",
              mode,
              ...(outputScript ? { output_script: outputScript } : {}),
            }),
          );
          translatedChunks.push(res.translated_text);
        }
        return translatedChunks.join("\n\n");
      },
    );
    return Response.json({
      translated_text: result.data,
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Translation failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
