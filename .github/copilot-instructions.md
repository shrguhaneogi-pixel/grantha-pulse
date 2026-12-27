# GranthaPulse Sarvam implementation notes

All live calls must use `SARVAM_API_KEY` and return HTTP 503 when absent. Keep shared 429 backoff and telemetry in `src/lib/sarvam.ts`. Every route under `src/app/api/**/route.ts` must use `runtime = "nodejs"` and `maxDuration = 60`.

## JavaScript SDK Document AI

- `file` must be an array, even for one file: `file: [file]`.
- `getStatus(jobId)` receives `jobId` positionally.
- Serialize schemas with `JSON.stringify(schema)`.

## Sarvam Prism

- Use synchronous text-only JSON with `POST /v2/systemone`.
- Do not send images or streaming requests.
- Supported modes include `noul`, `choice` with 2–255 options, and `score` with 2–10 levels.
- The limit is 32,768 tokens per question.
