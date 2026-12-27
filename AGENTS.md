# GranthaPulse contributor guide

- This is a Vercel-native Next.js 16 App Router repository.
- Keep all API handlers in `src/app/api/**/route.ts` with Node.js runtime and 60-second duration.
- Keep Sarvam auth, 429 retries, and telemetry in `src/lib/sarvam.ts`.
- Never add canned Sarvam responses to production routes.
- API-key absence must return HTTP 503.
- Keep the 10 Indian language codes plus `en-IN` shared throughout the UI and routes.

Before changing product integrations, review [`.github/copilot-instructions.md`](.github/copilot-instructions.md).
