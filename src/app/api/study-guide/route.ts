import type { SarvamAI } from "sarvamai";
import {
  formatSarvamError,
  getErrorStatus,
  getSarvamClient,
  languageOptions,
  missingKeyResponse,
  readJsonObject,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

class RetryableContentError extends Error {}

type StudyGuidePayload = {
  digest: string[];
  questions: string[];
  key_terms: { term: string; meaning: string }[];
};

const STUDY_GUIDE_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["digest", "questions", "key_terms"],
  properties: {
    digest: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
    questions: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
    key_terms: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["term", "meaning"],
        properties: {
          term: { type: "string" },
          meaning: { type: "string" },
        },
      },
    },
  },
};

function parseStudyGuideJson(raw: string): StudyGuidePayload {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "invalid JSON";
    throw new RetryableContentError(`Sarvam returned unparseable study guide JSON (${detail})`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new RetryableContentError("Sarvam returned an invalid study guide payload");
  }
  const obj = parsed as Record<string, unknown>;
  const digest = Array.isArray(obj.digest)
    ? obj.digest
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];
  const questions = Array.isArray(obj.questions)
    ? obj.questions
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];
  const key_terms = Array.isArray(obj.key_terms)
    ? obj.key_terms
        .filter(
          (item): item is { term: string; meaning: string } =>
            typeof item === "object" &&
            item !== null &&
            typeof (item as Record<string, unknown>).term === "string" &&
            typeof (item as Record<string, unknown>).meaning === "string",
        )
        .map((item) => ({ term: item.term.trim(), meaning: item.meaning.trim() }))
        .filter((item) => item.term.length > 0 && item.meaning.length > 0)
        .slice(0, 5)
    : [];
  if (digest.length === 0 || questions.length === 0 || key_terms.length === 0) {
    throw new RetryableContentError("Sarvam returned an empty or incomplete study guide");
  }
  return { digest, questions, key_terms };
}

async function retryTransient<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await retry429(operation);
  } catch (error) {
    const status = getErrorStatus(error);
    const isRetryableContent = error instanceof RetryableContentError;
    if (status === 402 || (!isRetryableContent && status !== 502 && status !== 503)) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
    return retry429(operation);
  }
}

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const language = typeof body.language === "string" ? body.language : "en-IN";
  if (!text) return Response.json({ error: "Chapter text is required" }, { status: 400 });

  const langOption = languageOptions.find((opt) => opt.code === language);
  const langLabel = langOption ? `${langOption.name} (${langOption.code})` : language;
  const isIndic = language !== "en-IN";
  const scriptRule = isIndic
    ? `CRITICAL: Write EVERY string value in "digest", "questions", and "key_terms" (both "term" and "meaning") strictly in ${langLabel} using its native script. Do NOT write English sentences.`
    : `Write all string values in clear English (${langLabel}).`;

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();
    const result = await withTelemetry(
      "Sarvam 105B",
      "sarvam-105b",
      "/api/study-guide",
      language,
      () =>
        retryTransient(async () => {
          const response = await client.chat.completions(
            {
              messages: [
                {
                  role: "system",
                  content: `You are a multilingual reading tutor. Analyze the given chapter and return ONLY valid JSON with no markdown fences and no placeholder text. Use exact English JSON keys: "digest" (array of 3 distinct, specific summary sentences from the chapter), "questions" (array of 3 specific Socratic recall questions about the chapter's ideas), and "key_terms" (array of 3 to 5 objects, each with "term" and "meaning" drawn directly from the chapter). ${scriptRule}`,
                },
                {
                  role: "user",
                  content: `Create a chapter-specific active-recall study guide in ${langLabel}. ${scriptRule}\nDo NOT echo instructions or generic labels—write real content grounded in the chapter below.\n\nChapter:\n${text}`,
                },
              ],
              model: "sarvam-105b",
              reasoning_effort: null as unknown as SarvamAI.ReasoningEffort,
              max_tokens: 8192,
              stream: false,
              temperature: 0.4,
              response_format: {
                type: "json_schema",
                json_schema: {
                  name: "study_guide",
                  strict: true,
                  schema: STUDY_GUIDE_SCHEMA,
                },
              },
            },
            { maxRetries: 0 },
          );
          const content = response.choices?.[0]?.message?.content?.trim();
          if (!content) {
            throw new RetryableContentError("Sarvam returned no study guide");
          }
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
