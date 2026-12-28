import { AgentSpec, SarvamManagedAgents } from "@sarvam/managed-agents";
import { languageOptions } from "@/lib/languages";
import {
  formatSarvamError,
  getErrorStatus,
  missingKeyResponse,
  readJsonObject,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const COACH_AGENT_NAME = "granthapulse-study-coach";

const COACH_SPEC = new AgentSpec({
  name: COACH_AGENT_NAME,
  description:
    "Compiles concise 3-section active-recall Reading Retention Plans and spaced-review schedules in Indian languages.",
  instructions: [
    "You are GranthaPulse Study Coach, a focused reading-retention tutor.",
    "Always reply in clean, concise Markdown in the exact language requested by the user.",
    "Structure every response with exactly three sections:",
    "1. ## Key Takeaways (3–5 crisp bullets anchored to the chapter and reader's notes)",
    "2. ## Spaced Review Schedule (a compact Markdown table for Day 1, Day 3, Day 7, and Day 21 tailored to the mastery result if provided)",
    "3. ## Active-Recall Prompts (3 targeted questions to test deep retention without re-reading)",
    "Be brief, warm, and scholarly. Do not use any external tools or ask follow-up questions.",
  ].join("\n"),
});

// In-memory cache so repeated judge clicks reuse the same managed agent ID.
let cachedAgentId: string | null = null;

function createManagedAgentsClient(): SarvamManagedAgents {
  // Set maxRetries: 0 so our shared retry429 controls backoff and never retries HTTP 402.
  return new SarvamManagedAgents({
    apiKey: process.env.SARVAM_API_KEY,
    timeout: 45_000,
    maxRetries: 0,
  });
}

async function resolveAgentId(
  client: SarvamManagedAgents,
): Promise<{ agentId: string; cached: boolean }> {
  const configured = process.env.SARVAM_COWORK_AGENT_ID?.trim();
  if (configured) {
    return { agentId: configured, cached: true };
  }

  if (cachedAgentId) {
    return { agentId: cachedAgentId, cached: true };
  }

  // Check if the study coach agent already exists on the workspace (survives cold starts).
  try {
    const listed = await retry429(() => client.agents.list());
    const agentsList = Array.isArray(listed.data) ? listed.data : [];
    const existing = agentsList.find(
      (agent) => agent.name === COACH_AGENT_NAME && typeof agent.id === "string",
    );
    if (existing?.id) {
      cachedAgentId = existing.id;
      return { agentId: existing.id, cached: true };
    }
  } catch (error) {
    if (getErrorStatus(error) === 402) throw error;
    // Continue to apply if listing fails transiently.
  }

  const applied = await retry429(() => client.agents.apply(COACH_SPEC));
  if (!applied.agentId) {
    throw new Error("Managed Agents did not return an agentId");
  }
  cachedAgentId = applied.agentId;
  return { agentId: applied.agentId, cached: applied.action === "unchanged" };
}

function asStringArray(value: unknown, max = 12): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (
        typeof item === "object" &&
        item !== null &&
        "term" in item &&
        "meaning" in item
      ) {
        return `${String((item as { term: unknown }).term)} — ${String((item as { meaning: unknown }).meaning)}`;
      }
      if (
        typeof item === "object" &&
        item !== null &&
        "markdown" in item
      ) {
        return String((item as { markdown: unknown }).markdown).trim();
      }
      return "";
    })
    .filter(Boolean)
    .slice(0, max);
}

export async function POST(request: Request) {
  if (!process.env.SARVAM_API_KEY) return missingKeyResponse();

  const body = await readJsonObject(request);
  if (!body) {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const chapterTitle =
    typeof body.chapterTitle === "string" ? body.chapterTitle.trim() : "";
  const language =
    typeof body.language === "string" && body.language.trim()
      ? body.language.trim()
      : "en-IN";
  const digest = asStringArray(body.digest, 10);
  const keyTerms = asStringArray(body.keyTerms, 15);
  const marginNotes = asStringArray(body.marginNotes, 10);

  if (!chapterTitle) {
    return Response.json(
      { error: "chapterTitle is required" },
      { status: 400 },
    );
  }

  if (body.digest !== undefined && !Array.isArray(body.digest)) {
    return Response.json(
      { error: "digest must be an array of strings" },
      { status: 400 },
    );
  }

  if (body.keyTerms !== undefined && !Array.isArray(body.keyTerms)) {
    return Response.json(
      { error: "keyTerms must be an array" },
      { status: 400 },
    );
  }

  if (body.marginNotes !== undefined && !Array.isArray(body.marginNotes)) {
    return Response.json(
      { error: "marginNotes must be an array" },
      { status: 400 },
    );
  }

  let prismSummary = "Not graded yet.";
  if (body.prismResults && typeof body.prismResults === "object") {
    const prism = body.prismResults as Record<string, unknown>;
    const level =
      typeof prism.selected_level === "string" ? prism.selected_level : "";
    const nextReview =
      typeof prism.next_review === "string" ? prism.next_review : "";
    if (level || nextReview) {
      prismSummary = `Mastery level: ${level || "unknown"}${nextReview ? ` | Suggested next review: ${nextReview}` : ""}`;
    }
  }

  const languageName =
    languageOptions.find((option) => option.code === language)?.name ?? language;

  const prompt = [
    `Create a concise 3-section Reading Retention Plan & Review Schedule in ${languageName} (${language}).`,
    `Chapter: ${chapterTitle}`,
    digest.length > 0 ? `Digest:\n- ${digest.join("\n- ")}` : "",
    keyTerms.length > 0 ? `Key terms:\n- ${keyTerms.join("\n- ")}` : "",
    `Prism mastery check: ${prismSummary}`,
    marginNotes.length > 0
      ? `Reader margin notes:\n- ${marginNotes.join("\n- ")}`
      : "",
    "Respond strictly in Markdown using the three sections: Key Takeaways, Spaced Review Schedule, Active-Recall Prompts.",
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const client = createManagedAgentsClient();

    const result = await withTelemetry(
      "Cowork / Managed Agents",
      "managed-agents",
      "/api/cowork/digest",
      language,
      async () => {
        const { agentId } = await resolveAgentId(client);
        const session = await retry429(() =>
          client.agents.sessions.create({ agentId }),
        );

        const stream = await retry429(() =>
          session.turns.stream({ input: prompt }),
        );

        let planMarkdown = "";
        for await (const event of stream) {
          if (event.type === "text-delta" && event.delta !== undefined) {
            planMarkdown += String(event.delta);
          }
        }

        const trimmed = planMarkdown.trim();
        if (!trimmed) {
          // Fallback to reading the completed turn status if no deltas arrived.
          const turnId = stream.responseId;
          if (turnId) {
            const finalTurn = await retry429(() =>
              session.turns.get(turnId),
            );
            const fallbackText = extractTextFromTurn(finalTurn);
            if (fallbackText) {
              return {
                session_id: session.id,
                agent_id: agentId,
                plan_markdown: fallbackText,
                status: "completed" as const,
              };
            }
          }
          throw new Error("Managed Agents turn returned an empty response.");
        }

        return {
          session_id: session.id,
          agent_id: agentId,
          plan_markdown: trimmed,
          status: "completed" as const,
        };
      },
    );

    return Response.json({
      ...result.data,
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const formatted = formatSarvamError(
      wrapped.error ?? caught,
      "Cowork retention plan failed",
    );
    return Response.json(
      { error: formatted.message, telemetry: wrapped.telemetry },
      { status: formatted.status },
    );
  }
}

function extractTextFromTurn(turn: unknown): string {
  if (!turn || typeof turn !== "object") return "";
  const record = turn as Record<string, unknown>;
  if (typeof record.outputText === "string" && record.outputText.trim()) {
    return record.outputText.trim();
  }
  if (typeof record.finalOutput === "string" && record.finalOutput.trim()) {
    return record.finalOutput.trim();
  }
  if (Array.isArray(record.output)) {
    const parts: string[] = [];
    for (const item of record.output) {
      if (item && typeof item === "object" && "content" in item) {
        const content = (item as { content?: unknown }).content;
        if (typeof content === "string") {
          parts.push(content);
        } else if (Array.isArray(content)) {
          for (const c of content) {
            if (c && typeof c === "object" && "text" in c && typeof (c as { text?: unknown }).text === "string") {
              parts.push((c as { text: string }).text);
            }
          }
        }
      }
    }
    return parts.join("\n").trim();
  }
  return "";
}
