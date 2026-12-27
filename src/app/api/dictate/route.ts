import type { SarvamAI } from "sarvamai";
import {
  formatSarvamError,
  getSarvamClient,
  missingKeyResponse,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_DICTATE_LANGUAGES = new Set<string>([
  "auto",
  "hi-IN",
  "bn-IN",
  "ta-IN",
  "te-IN",
  "mr-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "pa-IN",
  "or-IN",
  "en-IN",
]);

function parseVocabulary(raw: string): { word: string; description?: string }[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => {
          if (typeof item === "string" && item.trim()) {
            return { word: item.trim() };
          }
          if (
            typeof item === "object" &&
            item !== null &&
            typeof (item as Record<string, unknown>).term === "string"
          ) {
            const term = String((item as Record<string, unknown>).term).trim();
            const meaning = (item as Record<string, unknown>).meaning;
            return term
              ? {
                  word: term,
                  description:
                    typeof meaning === "string" ? meaning.trim().slice(0, 120) : undefined,
                }
              : null;
          }
          if (
            typeof item === "object" &&
            item !== null &&
            typeof (item as Record<string, unknown>).word === "string"
          ) {
            const word = String((item as Record<string, unknown>).word).trim();
            const description = (item as Record<string, unknown>).description;
            return word
              ? {
                  word,
                  description:
                    typeof description === "string"
                      ? description.trim().slice(0, 120)
                      : undefined,
                }
              : null;
          }
          return null;
        })
        .filter((item): item is { word: string; description?: string } => item !== null)
        .slice(0, 40);
    }
  } catch {
    // Fall back to comma-separated list
  }
  return trimmed
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean)
    .slice(0, 40)
    .map((word) => ({ word }));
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

  const audioField = form.get("audio") ?? form.get("file");
  if (!(audioField instanceof File) || audioField.size === 0) {
    return Response.json({ error: "Audio file is required" }, { status: 400 });
  }

  // Per DictateLanguageCode.d.ts: Odia is "or-IN" (NOT "od-IN").
  const rawLanguage = String(form.get("language") || "en-IN").trim();
  const languageCode = (
    ALLOWED_DICTATE_LANGUAGES.has(rawLanguage) ? rawLanguage : "auto"
  ) as SarvamAI.DictateLanguageCode;

  const vocabulary = parseVocabulary(String(form.get("vocabulary") || ""));

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();

    const result = await withTelemetry(
      "Dictate",
      "dictate-v1",
      "/api/dictate",
      languageCode,
      () =>
        retry429(async () => {
          const response = await client.dictate.transcribe({
            file: audioField,
            language_code: languageCode,
            mode: "codemix",
            style: {
              preset: "clean",
              rules:
                "Format the speaker's margin note as concise, clean Markdown bullet points. Remove fillers and fix punctuation.",
            },
            vocabulary: vocabulary.length > 0 ? vocabulary : undefined,
          });
          return response;
        }),
    );

    const noteMarkdown = result.data.text || result.data.transcript || "";
    return Response.json({
      note_markdown: noteMarkdown,
      transcript: result.data.transcript,
      text: result.data.text,
      model: result.data.model,
      degraded: result.data.degraded ?? null,
      corrections: result.data.corrections ?? [],
      telemetry: {
        ...result.telemetry,
        model: result.data.model || result.telemetry.model,
      },
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Dictate margin note failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
