import OpenAI from "openai";
import {
  formatSarvamError,
  missingKeyResponse,
  readJsonObject,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";
import { sampleChapters } from "@/data/samples";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();
  const body = await readJsonObject(request);
  if (!body) return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const language = typeof body.language === "string" ? body.language : "en-IN";
  if (!question) return Response.json({ error: "Question is required" }, { status: 400 });

  try {
    const result = await withTelemetry(
      "Token Factory",
      "deepseekv4.1-flash-1214",
      "/api/token-factory/search",
      language,
      async () => {
        const openai = new OpenAI({
          apiKey: process.env.SARVAM_API_KEY,
          baseURL: "https://api.sarvam.ai/v2",
        });
        const corpus = sampleChapters
          .map((chapter) => `CHAPTER: ${chapter.title}\n${chapter.text}`)
          .join("\n\n");
        const response = await retry429(() =>
          openai.chat.completions.create({
            model: "deepseekv4.1-flash-1214",
            messages: [
              {
                role: "system",
                content:
                  "Answer only from the bundled chapters. Name the chapter for every connection. Include 3 grounded insights.",
              },
              {
                role: "user",
                content: `Question: ${question}\n\nCorpus:\n${corpus}`,
              },
            ],
            temperature: 0.3,
          }),
        );
        return response.choices[0]?.message?.content ?? "";
      },
    );
    return Response.json({
      answer: result.data,
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Cross-chapter search failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}
