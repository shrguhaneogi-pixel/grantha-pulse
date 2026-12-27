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

const levels = ["forgot", "vague", "partial", "solid", "mastered"] as const;
const intervals = ["10 minutes", "1 day", "3 days", "7 days", "21 days"];

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  const source = typeof body.source === "string" ? body.source.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  const language = typeof body.language === "string" ? body.language : "en-IN";
  if (!source || !answer) {
    return Response.json({ error: "Source and recall answer are required" }, { status: 400 });
  }

  try {
    const client = getSarvamClient();
    if (!client) return missingKeyResponse();
    const result = await withTelemetry(
      "Sarvam Prism",
      "sarvam-prism",
      "/api/prism/grade",
      language,
      () =>
        retry429(() =>
          client.decisions.create({
            model: "sarvam-prism",
            state: `Chapter source:\n${source}\n\nRecall answer:\n${answer}`,
            questions: {
              mastery: {
                type: "score",
                instructions:
                  "Grade how accurately and completely the recall answer captures the chapter source, from forgot (0) to mastered (4).",
                criteria: [...levels],
              },
            },
          }),
        ),
    );
    const mastery = result.data.answers.mastery;
    const rawProbabilities =
      mastery && mastery.type === "score" ? mastery.probabilities : {};
    const probabilities = levels.map((level, index) => {
      const value = rawProbabilities[String(index)] ?? rawProbabilities[level];
      return Number.isFinite(value) ? Number(value) : 0;
    });
    const total = probabilities.reduce((sum, value) => sum + value, 0);
    const normalized =
      total > 0 ? probabilities.map((value) => value / total) : [0, 0, 0, 0, 0];
    let maxIndex = normalized.findIndex((value) => value > 0);
    if (maxIndex < 0) maxIndex = 0;
    normalized.forEach((value, index) => {
      if (value > normalized[maxIndex]) maxIndex = index;
    });
    return Response.json({
      calibrated: Object.fromEntries(
        levels.map((level, index) => [level, normalized[index]]),
      ),
      distribution: normalized,
      score: mastery && mastery.type === "score" ? mastery.score : maxIndex,
      confidence:
        mastery && mastery.type === "score" ? mastery.confidence : undefined,
      selected_level: levels[maxIndex],
      next_review: intervals[maxIndex],
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Mastery grading failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
