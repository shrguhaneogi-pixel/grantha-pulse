# GranthaPulse

**The Living Library** - a multilingual, zero-login active-recall reading sanctuary powered by the Sarvam AI ecosystem.

[![Live Demo](https://img.shields.io/badge/Live-granthapulse.vercel.app-2563eb?style=for-the-badge)](https://granthapulse.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Sarvam AI](https://img.shields.io/badge/Sarvam%20AI-11%20Products-ea580c?style=for-the-badge)](https://www.sarvam.ai/)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=for-the-badge)](LICENSE)

GranthaPulse turns reading into a guided learning loop: read a chapter, translate it, generate active-recall questions, speak an answer, receive calibrated feedback, and compile a spaced-review plan. The experience moves from a scroll-based 3D India Gate into a focused, language-aware reading studio.

<p align="center">
  <img src="public/screenshots/image copy.png" alt="GranthaPulse reading studio" width="100%">
</p>

> Replace or update `public/screenshots/granthapulse-studio.png` to refresh the project preview.

---

## Experience

### 1. Enter through the sanctuary

- Scroll through a full-screen Three.js interpretation of India Gate.
- Switch between celestial light and dark themes.
- Open the floating sanctuary and choose an Indian state.
- Jump directly into the studio with a pre-selected language.

### 2. Read, translate, and listen

- Read **12 curated public-domain works** across 5 collections (*Indian Philosophy*, *Fables & Wit*, *Poetry & Aesthetics*, *World Classics*, and *Science & Curiosity*) with collection filter chips, instant search, and *Read Next* links.
- Paste a custom chapter or excerpt.
- Translate side by side in formal, colloquial, or code-mixed tone.
- Switch transliteration between native script, Roman script, or fully native text.
- Generate narration with Bulbul.
- Keep your **Personal Bookshelf** locally under `granthapulse.shelf.v1` in `localStorage` (Prism mastery badges, next review dates, Dictate margin notes, Cowork plans, and `(chapterId, language)` caches for translations and study guides).

### 3. Practice active recall

- Generate a three-point study guide, Socratic questions, and key terms.
- Highlight important concepts inside the chapter.
- Record a spoken answer with Saaras.
- Grade understanding against the source passage with Sarvam Prism.
- Receive a calibrated mastery level and next-review date.

### 4. Expand the reading workspace

- Parse PDFs with Document AI.
- Dictate margin notes with Dictate.
- Clone a reference voice or synthesize text with Content Studio.
- Start a live Socratic voice call with Voice Agents.
- Compile a cross-book retention plan with Cowork / Managed Agents.
- Search concepts across the bundled library with Token Factory.

### 5. Inspect live engine activity

The Engine Inspector logs each call with the product, model, endpoint, language, status, timestamp, and latency.

---

## Supported languages

| Language        | Code    |
| --------------- | ------- |
| Hindi           | `hi-IN` |
| Bengali         | `bn-IN` |
| Tamil           | `ta-IN` |
| Telugu          | `te-IN` |
| Marathi         | `mr-IN` |
| Gujarati        | `gu-IN` |
| Kannada         | `kn-IN` |
| Malayalam       | `ml-IN` |
| Punjabi         | `pa-IN` |
| Odia            | `or-IN` |
| English (India) | `en-IN` |

Odia is normalized to `od-IN` for Sarvam APIs that require it and remains `or-IN` for Dictate.

---

## Sarvam AI integration

| Product                 | GranthaPulse feature             | API route                        |
| ----------------------- | -------------------------------- | -------------------------------- |
| Sarvam 105B             | Study guides and Socratic recall | `POST /api/study-guide`          |
| Mayura                  | Translation and transliteration  | `POST /api/translate`            |
| Bulbul                  | Audio narration                  | `POST /api/tts`                  |
| Saaras                  | Spoken-answer transcription      | `POST /api/stt`                  |
| Sarvam Prism            | Calibrated mastery grading       | `POST /api/prism/grade`          |
| Token Factory           | Cross-book conceptual search     | `POST /api/token-factory/search` |
| Document AI             | PDF parsing                      | `POST /api/doc-ai/parse`         |
| Dictate                 | Voice-to-note dictation          | `POST /api/dictate`              |
| Content Studio          | Reference voice cloning          | `POST /api/studio/voice-clone`   |
| Voice Agents            | Live spoken recall tutor         | `/api/voice-agent/*`             |
| Cowork / Managed Agents | Markdown retention plan          | `POST /api/cowork/digest`        |

The API routes use the Node.js runtime with a 60-second Vercel duration. Shared helpers provide:

- missing-key `503` responses
- HTTP `429` exponential backoff
- immediate surfacing of HTTP `402` credit exhaustion
- live call telemetry
- centralized Sarvam language normalization

---

## Tech stack

- Next.js 16 App Router
- React 19
- TypeScript 5
- Tailwind CSS 4
- Three.js
- D3 Geo / TopoJSON
- Sarvam SDK and REST integrations
- Vercel
- Lucide React

---

## Local setup

### Prerequisites

- Node.js 20 or newer
- npm
- A Sarvam API key for live integrations

### Install and run

```bash
git clone <repository-url>
cd granthapulse
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The interface and `/api/health` remain available without an API key. Live Sarvam routes return `503` with:

```json
{
  "error": "SARVAM_API_KEY is not configured"
}
```

---

## Environment variables

| Variable                 | Required          | Purpose                                                       |
| ------------------------ | ----------------- | ------------------------------------------------------------- |
| `SARVAM_API_KEY`         | Live products     | Main SDK, REST, OpenAI-compatible, and Cowork integration key |
| `SARVAM_VOICE_AGENT_ID`  | Voice Agents      | Managed voice app ID                                          |
| `SARVAM_ORG_ID`          | Voice Agents      | Sarvam organization ID                                        |
| `SARVAM_WORKSPACE_ID`    | Voice Agents      | Sarvam workspace ID                                           |
| `SARVAM_VOICE_API_KEY`   | Optional override | Dedicated Voice Agents `X-API-Key`                            |
| `SARVAM_COWORK_AGENT_ID` | Optional          | Reuse a specific Cowork / Managed Agent                       |

Only `SARVAM_API_KEY` is required for the general live demo. Voice Agents additionally needs the app, organization, and workspace IDs.

---

## Deep links

```text
/                    # India Gate landing page
/?lang=hi-IN         # Hindi reading studio
/?lang=bn-IN         # Bengali reading studio
/?lang=or-IN         # Odia reading studio
/?lang=en-IN         # English (India) reading studio
```

Empty or invalid `lang` values return the landing page.

---

## Project structure

```text
src/
├── app/
│   ├── api/                  # Sarvam server routes
│   ├── globals.css           # Global visual system
│   ├── layout.tsx            # Fonts and metadata
│   └── page.tsx              # Landing/studio router
├── components/
│   ├── landing/              # Three.js sanctuary and India map
│   ├── GranthaStudio.tsx     # Reading workspace
│   ├── EngineInspector.tsx   # Live telemetry
│   └── VoiceRecallCall.tsx   # Voice Agents client
├── data/
│   └── samples.ts            # 12 curated public-domain works across 5 collections
└── lib/
    ├── languages.ts          # Shared language codes
    ├── sarvam.ts             # Shared SDK, retry, and telemetry helpers
    └── shelfStore.ts         # SSR-safe localStorage shelf (granthapulse.shelf.v1)
public/
├── landing/                  # Celestial and landing assets
├── samples/                  # 3 sample PDFs and reference WAV
└── screenshots/              # README preview
scripts/
└── record-live-demo.mjs      # Live demo capture workflow
```

---

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

The project was last verified successfully with all three commands.

---

## Deployment

GranthaPulse is configured for Vercel. Import the repository, select the Next.js framework preset, and add the environment variables above in Project Settings.

The default build and install commands are:

```bash
npm ci
npm run build
```

---

## Demo assets

The repository includes one-click test files:

- `public/samples/sample-chapter.pdf` (*Sadhana* excerpt)
- `public/samples/panchatantra-fable.pdf` (*The Lion Makers*)
- `public/samples/karma-yoga-notes.pdf` (*Karma Yoga* lecture notes)
- `public/samples/sample-voice.wav` (reference WAV for Voice Cloning)

They are useful for Document AI and Voice Cloning flows without additional setup.

---

## License

Licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE).
