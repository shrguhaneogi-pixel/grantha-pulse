import { SarvamAIClient } from "sarvamai";

export const languages = [
  "hi-IN",
  "bn-IN",
  "ta-IN",
  "te-IN",
  "mr-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "pa-IN",
  "or-IN",
  "en-IN",
] as const;

export type LanguageCode = (typeof languages)[number];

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
      const status =
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error
          ? Number((error as { statusCode?: number }).statusCode)
          : typeof error === "object" &&
              error !== null &&
              "status" in error
            ? Number((error as { status?: number }).status)
            : 0;
      if (status !== 429 || attempt === retries - 1) throw error;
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
