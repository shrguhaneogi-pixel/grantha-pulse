import {
  formatSarvamError,
  getErrorStatus,
  retry429,
  withTelemetry,
} from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const VOICE_AGENT_RUNTIME_BASE = "https://apps.sarvam.ai/api/app-runtime";

class UpstreamStatusError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function GET(
  request: Request,
  context: {
    params: Promise<{ orgId: string; workspaceId: string; appId: string }>;
  },
) {
  const apiKey =
    process.env.SARVAM_VOICE_API_KEY?.trim() ||
    process.env.SARVAM_API_KEY?.trim() ||
    "";
  const configuredAppId = process.env.SARVAM_VOICE_AGENT_ID?.trim() || "";
  const configuredOrgId = process.env.SARVAM_ORG_ID?.trim() || "";
  const configuredWorkspaceId = process.env.SARVAM_WORKSPACE_ID?.trim() || "";

  const reqUrl = new URL(request.url);
  const language = reqUrl.searchParams.get("language") || "en-IN";
  const interactionType =
    reqUrl.searchParams.get("interaction_type") || "call";
  const version = reqUrl.searchParams.get("version");

  const makeErrorTelemetry = () => ({
    product: "Voice Agents",
    model: "sarvam-voice-agent",
    endpoint: "/api/voice-agent/orgs/.../url",
    latency_ms: 0,
    language,
    status: "error" as const,
    timestamp: new Date().toISOString(),
  });

  if (!apiKey) {
    return Response.json(
      {
        error:
          "SARVAM_API_KEY (or SARVAM_VOICE_API_KEY) is not configured for Voice Agents.",
        telemetry: makeErrorTelemetry(),
      },
      { status: 503 },
    );
  }

  if (!configuredAppId) {
    return Response.json(
      {
        error:
          "SARVAM_VOICE_AGENT_ID is not configured. Add it to .env.local and Vercel environment variables.",
        telemetry: makeErrorTelemetry(),
      },
      { status: 503 },
    );
  }

  const routeParams = await context.params;
  const resolvedOrgId =
    configuredOrgId ||
    (routeParams.orgId && routeParams.orgId !== "unconfigured"
      ? routeParams.orgId
      : "");
  const resolvedWorkspaceId =
    configuredWorkspaceId ||
    (routeParams.workspaceId && routeParams.workspaceId !== "unconfigured"
      ? routeParams.workspaceId
      : "");
  const resolvedAppId = configuredAppId;

  if (!resolvedOrgId || !resolvedWorkspaceId) {
    const missing = [
      !resolvedOrgId ? "SARVAM_ORG_ID" : null,
      !resolvedWorkspaceId ? "SARVAM_WORKSPACE_ID" : null,
    ].filter(Boolean);
    return Response.json(
      {
        error: `Voice Agents runtime requires ${missing.join(" and ")} (required by @sarvam/voice-agents-sdk app-runtime URL).`,
        missing,
        telemetry: makeErrorTelemetry(),
      },
      { status: 503 },
    );
  }

  const upstreamUrl = new URL(
    `${VOICE_AGENT_RUNTIME_BASE}/orgs/${encodeURIComponent(resolvedOrgId)}/workspaces/${encodeURIComponent(resolvedWorkspaceId)}/apps/${encodeURIComponent(resolvedAppId)}/url`,
  );
  upstreamUrl.searchParams.set("interaction_type", interactionType);
  if (version) {
    upstreamUrl.searchParams.set("version", version);
  }

  try {
    const result = await withTelemetry(
      "Voice Agents",
      "sarvam-voice-agent",
      "/api/voice-agent/orgs/.../url",
      language,
      async () => {
        const response = await retry429(async () => {
          const res = await fetch(upstreamUrl.toString(), {
            method: "GET",
            headers: {
              "X-API-Key": apiKey,
              Accept: "application/json",
            },
            cache: "no-store",
          });

          if (res.status === 429) {
            throw new UpstreamStatusError(429, "Voice Agents rate limited");
          }
          return res;
        });

        const text = await response.text();
        let parsed: Record<string, unknown> | null = null;
        try {
          parsed = text ? (JSON.parse(text) as Record<string, unknown>) : null;
        } catch {
          parsed = null;
        }

        if (!response.ok) {
          const rawMessage =
            (parsed &&
              typeof parsed.error === "object" &&
              parsed.error !== null &&
              "message" in parsed.error &&
              String((parsed.error as { message?: unknown }).message)) ||
            (parsed && typeof parsed.detail === "string" && parsed.detail) ||
            text.slice(0, 200) ||
            `HTTP ${response.status}`;

          throw new UpstreamStatusError(response.status, rawMessage);
        }

        if (
          !parsed ||
          typeof parsed.url !== "string" ||
          typeof parsed.reference_id !== "string"
        ) {
          throw new UpstreamStatusError(
            502,
            "Voice Agents upstream did not return signed url and reference_id.",
          );
        }

        return {
          url: parsed.url,
          reference_id: parsed.reference_id,
        };
      },
    );

    return Response.json({
      url: result.data.url,
      reference_id: result.data.reference_id,
      telemetry: result.telemetry,
    });
  } catch (caught) {
    const wrapped = caught as { error?: unknown; telemetry?: unknown };
    const innerError = wrapped.error ?? caught;
    const status = getErrorStatus(innerError);

    if (status === 401) {
      return Response.json(
        {
          error:
            "Voice Agents rejected the API key format (HTTP 401). Set SARVAM_VOICE_API_KEY to a Voice Agents workspace key from apps.sarvam.ai.",
          telemetry: wrapped.telemetry,
        },
        { status: 401 },
      );
    }

    const formatted = formatSarvamError(
      innerError,
      "Voice Agents signed URL request failed",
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
