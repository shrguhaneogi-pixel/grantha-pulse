import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SarvamAI } from "sarvamai";
import {
  formatSarvamError,
  getErrorStatus,
  getSarvamClient,
  missingKeyResponse,
  normalizeSarvamLanguage,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const SAMPLE_VOICE_PATH = path.join(
  process.cwd(),
  "public",
  "samples",
  "sample-voice.wav",
);
const SAMPLE_VOICE_NAME = "GranthaPulse Sample Narrator";

// In-memory cache so repeated judge clicks reuse the same cloned voice_id.
let cachedSampleVoiceId: string | null = null;

async function getOrCreateSampleVoice(
  client: NonNullable<ReturnType<typeof getSarvamClient>>,
): Promise<{ voiceId: string; cached: boolean }> {
  if (cachedSampleVoiceId) {
    return { voiceId: cachedSampleVoiceId, cached: true };
  }

  // Check if the sample voice already exists in the workspace to survive cold starts.
  try {
    const listed = await retry429(() =>
      client.voiceCloning.listVoices({
        search: SAMPLE_VOICE_NAME,
        limit: 10,
      }),
    );
    const existing = listed.data?.voices?.find(
      (voice) => voice.name === SAMPLE_VOICE_NAME && voice.id,
    );
    if (existing?.id) {
      cachedSampleVoiceId = existing.id;
      return { voiceId: existing.id, cached: true };
    }
  } catch (error) {
    if (getErrorStatus(error) === 402) throw error;
    // Continue to create if listing fails transiently.
  }

  const bytes = await readFile(SAMPLE_VOICE_PATH);
  const sampleFile = new File([bytes], "sample-voice.wav", {
    type: "audio/wav",
  });
  const created = await retry429(() =>
    client.voiceCloning.createVoice({
      file: sampleFile,
      name: SAMPLE_VOICE_NAME,
      language: "en-IN",
      style: "audiobooks",
      remove_background_noise: false,
    }),
  );
  const voiceId = created.data?.voice_id;
  if (!voiceId) {
    throw new Error("Sarvam Voice Cloning did not return a voice_id");
  }
  cachedSampleVoiceId = voiceId;
  return { voiceId, cached: false };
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
  const textRaw = String(form.get("text") || "").trim();
  const languageRaw = String(form.get("language") || "hi-IN").trim() || "hi-IN";
  const normalizedLanguage = normalizeSarvamLanguage(
    languageRaw,
  ) as SarvamAI.VoiceCloningLanguage;
  const audioField = form.get("audio") ?? form.get("file");

  if (!textRaw) {
    return Response.json(
      { error: "Summary text to narrate is required" },
      { status: 400 },
    );
  }
  if (!useSample && (!(audioField instanceof File) || audioField.size === 0)) {
    return Response.json(
      { error: "Provide a reference audio clip or set use_sample=true" },
      { status: 400 },
    );
  }

  // VoiceCloningRequest.text max length is 1000 chars.
  const text = textRaw.slice(0, 980);

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();

    const result = await withTelemetry(
      "Content Studio (Voice Cloning)",
      "voice-clone-v1",
      "/api/studio/voice-clone",
      languageRaw,
      async () => {
        let voiceId: string;
        let cachedVoice = false;

        if (useSample) {
          const sample = await getOrCreateSampleVoice(client);
          voiceId = sample.voiceId;
          cachedVoice = sample.cached;
        } else {
          const customFile = audioField as File;
          const created = await retry429(() =>
            client.voiceCloning.createVoice({
              file: customFile,
              name: `GranthaPulse Reader ${Date.now()}`,
              language: normalizedLanguage,
              style: "audiobooks",
              remove_background_noise: true,
            }),
          );
          voiceId = created.data?.voice_id;
          if (!voiceId) {
            throw new Error("Voice creation did not return a voice_id");
          }
        }

        const converted = await retry429(() =>
          client.voiceCloning.convert({
            voice_id: voiceId,
            text,
            language_code: normalizedLanguage,
            output_audio_codec: "wav",
          }),
        );

        const audioB64 = converted.audio_b64 || converted.audio;
        if (!audioB64) {
          throw new Error("Voice Cloning returned no audio payload");
        }

        return {
          audio_base64: audioB64,
          content_type: "audio/wav",
          voice_id: voiceId,
          cached_voice: cachedVoice,
          audio_duration: converted.audio_duration ?? null,
        };
      },
    );

    return Response.json({ ...result.data, telemetry: result.telemetry });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Voice cloning narration failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
