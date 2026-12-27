import { missingKeyResponse, sarvamFetch, withTelemetry } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const form = await request.formData();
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
        multipart.append("file", file, "recall.webm");
        multipart.append("model", "saaras:v4");
        multipart.append("mode", mode);
        multipart.append("language_code", language === "or-IN" ? "od-IN" : language);
        multipart.append("keyterms", keytermsRaw);
        const response = await sarvamFetch("/speech-to-text", {
          method: "POST",
          body: multipart,
        });
        if (!response.ok) {
          throw new Error(`Saaras returned ${response.status}`);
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
    const wrapped = caught as { telemetry?: unknown };
    return Response.json(
      { error: "Speech transcription failed", telemetry: wrapped.telemetry },
      { status: 502 },
    );
  }
}
