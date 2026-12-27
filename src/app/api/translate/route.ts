import { getSarvamClient, missingKeyResponse, retry429, withTelemetry } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await request.json();
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const target = typeof body.target_language === "string" ? body.target_language : "hi-IN";
  const source = typeof body.source_language === "string" ? body.source_language : "en-IN";
  const mode = ["formal", "modern-colloquial", "code-mixed"].includes(body.mode)
    ? body.mode
    : "formal";
  const outputScript = ["roman", "fully-native"].includes(body.output_script)
    ? body.output_script
    : undefined;
  if (!text) return Response.json({ error: "Text is required" }, { status: 400 });

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();
    const result = await withTelemetry(
      "Mayura",
      "mayura:v1",
      "/api/translate",
      target,
      () =>
        retry429(async () =>
          client.text.translate({
            input: text,
            source_language_code: source === "or-IN" ? "od-IN" : source,
            target_language_code: target === "or-IN" ? "od-IN" : target,
            model: "mayura:v1",
            mode,
            output_script: outputScript,
          }),
        ),
    );
    return Response.json({
      translated_text: result.data.translated_text,
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { telemetry?: unknown };
    return Response.json(
      { error: "Translation failed", telemetry: wrapped.telemetry },
      { status: 502 },
    );
  }
}
