import { SarvamAIClient } from "sarvamai";
export {
  languageOptions,
  languages,
  type LanguageCode,
} from "@/lib/languages";

export async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeSarvamLanguage(code: string): string {
  return code === "or-IN" ? "od-IN" : code;
}

export function getErrorStatus(error: unknown): number {
  if (typeof error === "object" && error !== null) {
    if ("statusCode" in error && Number.isFinite(Number((error as { statusCode?: unknown }).statusCode))) {
      return Number((error as { statusCode?: unknown }).statusCode);
    }
    if ("status" in error && Number.isFinite(Number((error as { status?: unknown }).status))) {
      return Number((error as { status?: unknown }).status);
    }
  }
  return 0;
}

export function formatSarvamError(error: unknown, fallback: string): { status: number; message: string } {
  const status = getErrorStatus(error);
  if (status === 402) {
    return {
      status: 402,
      message: "Sarvam API credits exhausted (HTTP 402 Payment Required).",
    };
  }
  if (error instanceof Error && error.message) {
    return {
      status: status >= 400 && status < 600 ? status : 502,
      message: `${fallback}: ${error.message}`,
    };
  }
  return { status: 502, message: fallback };
}

export type Telemetry = {
  product: string;
  model: string;
  endpoint: string;
  latency_ms: number;
  language: string;
  status: "success" | "error";
  timestamp: string;
};

export function missingKeyResponse(): Response {
  return Response.json(
    { error: "SARVAM_API_KEY is not configured" },
    { status: 503 },
  );
}

export function getSarvamClient(): SarvamAIClient | null {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return null;
  return new SarvamAIClient({ apiSubscriptionKey: key });
}

export async function retry429<T>(
  operation: () => Promise<T>,
  retries = 3,
): Promise<T> {
  let delay = 250;
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const status = getErrorStatus(error);
      // Never retry HTTP 402 (credits exhausted) or non-429 errors
      if (status === 402 || status !== 429 || attempt === retries - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
  throw new Error("Sarvam retry exhausted");
}

export async function sarvamFetch(
  path: string,
  init: RequestInit,
  retries = 3,
): Promise<Response> {
  return retry429(async () => {
    const response = await fetch(`https://api.sarvam.ai${path}`, {
      ...init,
      headers: {
        "api-subscription-key": process.env.SARVAM_API_KEY ?? "",
        ...init.headers,
      },
    });
    if (response.status === 429) {
      throw new ResponseError(429);
    }
    return response;
  }, retries);
}

class ResponseError extends Error {
  statusCode: number;
  constructor(statusCode: number) {
    super(`HTTP ${statusCode}`);
    this.statusCode = statusCode;
  }
}

export async function withTelemetry<T>(
  product: string,
  model: string,
  endpoint: string,
  language: string,
  operation: () => Promise<T>,
): Promise<{ data: T; telemetry: Telemetry }> {
  const start = performance.now();
  try {
    const data = await operation();
    return {
      data,
      telemetry: {
        product,
        model,
        endpoint,
        latency_ms: Math.round(performance.now() - start),
        language,
        status: "success",
        timestamp: new Date().toISOString(),
      },
    };
  } catch (error) {
    throw {
      error,
      telemetry: {
        product,
        model,
        endpoint,
        latency_ms: Math.round(performance.now() - start),
        language,
        status: "error" as const,
        timestamp: new Date().toISOString(),
      },
    };
  }
}
