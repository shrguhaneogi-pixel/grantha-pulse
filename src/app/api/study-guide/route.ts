import {
  formatSarvamError,
  getSarvamClient,
  missingKeyResponse,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await request.json();
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const language = typeof body.language === "string" ? body.language : "en-IN";
  if (!text) return Response.json({ error: "Chapter text is required" }, { status: 400 });

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();
    const result = await withTelemetry(
      "Sarvam 105B",
      "sarvam-105b",
      "/api/study-guide",
      language,
      () =>
        retry429(async () => {
          const response = await client.chat.completions({
            messages: [
              {
                role: "system",
                content:
                  "You are a multilingual reading tutor. Return only valid JSON with no markdown fences.",
              },
              {
                role: "user",
                content: `Create a study guide in ${language} from this chapter. Return exactly: {"digest":["three short points"],"questions":["three Socratic questions"],"key_terms":[{"term":"string","meaning":"string"}]}. Chapter:\n${text}`,
              },
            ],
            model: "sarvam-105b",
            reasoning_effort: "low",
            max_tokens: 4096,
            stream: false,
            response_format: { type: "json_object" },
          });
          const content = response.choices[0]?.message?.content;
          if (!content) throw new Error("Sarvam returned no study guide");
          return JSON.parse(content);
        }),
    );
    return Response.json({ ...result.data, telemetry: result.telemetry });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Study guide generation failed",
    );
    return Response.json(
      {
        error: formatted.message,
        telemetry: wrapped.telemetry,
      },
      { status: formatted.status },
    );
  }
}
