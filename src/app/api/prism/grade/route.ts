import { missingKeyResponse, sarvamFetch, withTelemetry } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const levels = ["forgot", "vague", "partial", "solid", "mastered"] as const;
const intervals = ["10 minutes", "1 day", "3 days", "7 days", "21 days"];

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await request.json();
  const source = typeof body.source === "string" ? body.source.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  const language = typeof body.language === "string" ? body.language : "en-IN";
  if (!source || !answer) {
    return Response.json({ error: "Source and recall answer are required" }, { status: 400 });
  }

  try {
    const result = await withTelemetry(
      "Sarvam Prism",
      "systemone",
      "/api/prism/grade",
      language,
      async () => {
        const response = await sarvamFetch("/v2/systemone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "score",
            levels: [...levels],
            question: "Compare the recall answer against the chapter source.",
            text: `Chapter source:\n${source}\n\nRecall answer:\n${answer}`,
          }),
        });
        if (!response.ok) throw new Error(`Prism returned ${response.status}`);
        return response.json();
      },
    );
    const raw = result.data as Record<string, unknown>;
    const rawDistribution =
      typeof raw.distribution === "object" && raw.distribution
        ? (raw.distribution as Record<string, number>)
        : typeof raw.probabilities === "object" && raw.probabilities
          ? (raw.probabilities as Record<string, number>)
          : {};
    const probabilities = levels.map((level) => {
      const value = rawDistribution[level];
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
      selected_level: levels[maxIndex],
      next_review: intervals[maxIndex],
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { telemetry?: unknown };
    return Response.json(
      { error: "Mastery grading failed", telemetry: wrapped.telemetry },
      { status: 502 },
    );
  }
}
