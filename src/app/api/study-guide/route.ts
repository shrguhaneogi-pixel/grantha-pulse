import {
  formatSarvamError,
  getSarvamClient,
  missingKeyResponse,
  readJsonObject,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

type StudyGuidePayload = {
  digest: string[];
  questions: string[];
  key_terms: { term: string; meaning: string }[];
};

function parseStudyGuideJson(raw: string): StudyGuidePayload {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed: unknown = JSON.parse(cleaned);
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Sarvam returned an invalid study guide payload");
  }
  const obj = parsed as Record<string, unknown>;
  const digest = Array.isArray(obj.digest)
    ? obj.digest.filter((item): item is string => typeof item === "string")
    : [];
  const questions = Array.isArray(obj.questions)
    ? obj.questions.filter((item): item is string => typeof item === "string")
    : [];
  const key_terms = Array.isArray(obj.key_terms)
    ? obj.key_terms.filter(
        (item): item is { term: string; meaning: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as Record<string, unknown>).term === "string" &&
          typeof (item as Record<string, unknown>).meaning === "string",
      )
    : [];
  if (digest.length === 0 && questions.length === 0 && key_terms.length === 0) {
    throw new Error("Sarvam returned an empty study guide");
  }
  return { digest, questions, key_terms };
}

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "Invalid JSON body" }, { status: 400 });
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
          return parseStudyGuideJson(content);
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
