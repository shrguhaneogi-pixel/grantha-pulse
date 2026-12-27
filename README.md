# GranthaPulse

GranthaPulse is a zero-login, Vercel-native reading studio for Sarvam AI Year-End Hackathon Track 01: Read More Books.

## Local setup

```bash
npm install
cp .env.example .env.local
# Set SARVAM_API_KEY in .env.local
npm run dev
```

Open `http://localhost:3000`.

Without `SARVAM_API_KEY`, the interface and health endpoint remain available. Live Sarvam routes return HTTP 503 with `{ "error": "SARVAM_API_KEY is not configured" }`.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | Live demo | Sarvam SDK, native Sarvam fetch, Prism, and Token Factory |

## Architecture

- `src/app/api/**/route.ts`: Vercel Node.js route handlers.
- `src/lib/sarvam.ts`: Shared client helper, 429 retry, and telemetry.
- `src/data/samples.ts`: Three public-domain reading chapters.
- `src/components/EngineInspector.tsx`: Live call log.
- `src/app/page.tsx`: Reading, recall, and cross-book workspace.

## Product matrix

| Product | Status | Integration |
| --- | --- | --- |
| Sarvam 105B | Live | `/api/study-guide` |
| Mayura | Live | `/api/translate` |
| Bulbul | Live | `/api/tts` |
| Saaras | Live | `/api/stt` |
| Sarvam Prism | Live | `/api/prism/grade` |
| Token Factory | Live | `/api/token-factory/search` |

## Verification

```bash
npm run typecheck
npm run build
```
