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

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const language = typeof body.language === "string" ? body.language : "en-IN";
  if (!text) return Response.json({ error: "Text is required" }, { status: 400 });

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();
    const result = await withTelemetry(
      "Bulbul",
      "bulbul:v4-flash",
      "/api/tts",
      language,
      () =>
        retry429(async () =>
          client.textToSpeech.convert({
            text: text.slice(0, 2500),
            language_code: normalizeSarvamLanguage(language) as SarvamAI.TextToSpeechLanguage,
            model: "bulbul:v4-flash",
            output_audio_codec: "wav",
          }),
        ),
    );
    const audio = result.data.audios[0];
    if (!audio) throw new Error("No audio returned");
    return Response.json({
      audio_base64: audio,
      content_type: "audio/wav",
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Speech synthesis failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
