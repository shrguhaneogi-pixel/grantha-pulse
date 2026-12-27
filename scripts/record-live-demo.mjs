import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const APP_URL = "https://granthapulse.vercel.app";
const ARTIFACTS_DIR = path.join(ROOT, "artifacts");
const AUDIO_DIR = path.join(ARTIFACTS_DIR, "audio");
const VIDEO_DIR = path.join(ARTIFACTS_DIR, "raw-video");
const OUTPUT_MP4 = path.join(ARTIFACTS_DIR, "granthapulse-live-demo.mp4");
const OUTPUT_SRT = path.join(ARTIFACTS_DIR, "granthapulse-live-demo.srt");
const META_JSON = path.join(ARTIFACTS_DIR, "demo-metadata.json");

const require = createRequire(import.meta.url);
const toolsRequire = createRequire(path.join(ROOT, "artifacts", "tools", "package.json"));

const { chromium } = toolsRequire("playwright-core");
const ffmpegPath = toolsRequire("ffmpeg-static");
const ffprobeStatic = toolsRequire("ffprobe-static");
const ffprobePath = ffprobeStatic.path;
const { SarvamAIClient } = require("sarvamai");

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

function loadEnvKey(name) {
  if (process.env[name]) return process.env[name].trim();
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return "";
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (k === name) return v;
  }
  return "";
}

const SARVAM_API_KEY = loadEnvKey("SARVAM_API_KEY");
if (!SARVAM_API_KEY) {
  console.error("Missing SARVAM_API_KEY in .env.local or environment.");
  process.exit(1);
}

function findChromiumExecutable() {
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const base = path.join(localAppData, "ms-playwright");
    if (fs.existsSync(base)) {
      const dirs = fs
        .readdirSync(base)
        .filter((d) => d.startsWith("chromium-"))
        .sort()
        .reverse();
      for (const dir of dirs) {
        for (const rel of [
          path.join("chrome-win64", "chrome.exe"),
          path.join("chrome-win", "chrome.exe"),
        ]) {
          const candidate = path.join(base, dir, rel);
          if (fs.existsSync(candidate)) return candidate;
        }
      }
    }
  }
  return undefined;
}

function runBin(bin, args, label) {
  const res = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(`${label} failed (exit ${res.status}):\n${res.stderr || res.stdout}`);
  }
  return res.stdout;
}

function probeDurationSec(filePath) {
  const out = runBin(
    ffprobePath,
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    `ffprobe duration (${path.basename(filePath)})`,
  );
  const sec = Number.parseFloat(out.trim());
  if (!Number.isFinite(sec) || sec <= 0) {
    throw new Error(`Invalid duration for ${filePath}: ${out}`);
  }
  return sec;
}

function formatSrtTime(seconds) {
  const msTotal = Math.max(0, Math.round(seconds * 1000));
  const ms = msTotal % 1000;
  const sTotal = Math.floor(msTotal / 1000);
  const s = sTotal % 60;
  const mTotal = Math.floor(sTotal / 60);
  const m = mTotal % 60;
  const h = Math.floor(mTotal / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function synthesizeWav(client, text, outPath, languageCode = "en-IN") {
  let delay = 400;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await client.textToSpeech.convert({
        text: text.slice(0, 2500),
        language_code: languageCode,
        model: "bulbul:v4-flash",
        output_audio_codec: "wav",
      });
      const b64 = response.audios?.[0];
      if (!b64) throw new Error("Empty audio returned from Bulbul");
      fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
      return outPath;
    } catch (err) {
      const status = Number(err?.statusCode ?? err?.status ?? 0);
      if (status === 402) {
        throw new Error("Sarvam API credits exhausted (HTTP 402).");
      }
      if (status === 429 && attempt < 3) {
        await sleep(delay);
        delay *= 2;
        continue;
      }
      throw err;
    }
  }
}

const SCENES = [
  {
    id: "scene1",
    badge: "Sarvam 105B · Socratic Recall",
    sub: "Scene 1 of 5 · Zero-login live study guide",
    narration:
      "Meet GranthaPulse, a zero-login active recall reading studio built for Track One, Read More Books. With one click on Judge Demo, Sarvam 105B distills any chapter into a three-point digest, Socratic recall questions, and key terms.",
  },
  {
    id: "scene2",
    badge: "Mayura + Bulbul · 10 Indian Languages",
    sub: "Scene 2 of 5 · Side-by-side translation, transliteration & narration",
    narration:
      "Readers can switch seamlessly across ten Indian languages. Mayura delivers side-by-side Hindi translation and Roman transliteration, then switches to Odia while Bulbul synthesizes natural playable audio narration right in the browser.",
  },
  {
    id: "scene3",
    badge: "Saaras + Sarvam Prism · Calibrated Mastery",
    sub: "Scene 3 of 5 · Live voice recall & 5-level grading",
    narration:
      "In Voice and Active Recall, Saaras transcribes real spoken audio from the browser microphone. Sarvam Prism then grades understanding against the chapter source with five calibrated probability levels and a spaced-repetition review date.",
  },
  {
    id: "scene4",
    badge: "Token Factory · Cross-Book Synthesis",
    sub: "Scene 4 of 5 · Conceptual search across bundled chapters",
    narration:
      "Next, Cross-Book Connections powered by Token Factory links ideas across Marcus Aurelius, Panchatantra, and Rabindranath Tagore, returning grounded insights that cite each chapter.",
  },
  {
    id: "scene5",
    badge: "Live Sarvam Engine Inspector",
    sub: "Scene 5 of 5 · 6 live products · 10 Indian languages · granthapulse.vercel.app",
    narration:
      "Finally, the Sarvam Engine Inspector reveals live telemetry for every call in this session: exact model IDs, language codes, statuses, and latencies across all six Sarvam AI products. Try GranthaPulse live at granthapulse.vercel.app.",
  },
];

const RECALL_SPOKEN_TEXT =
  "Marcus Aurelius teaches that we cannot control external events or other people's opinions. Freedom comes from controlling our own attention, judgment, and virtuous response in each moment.";

async function generateVoiceAssets() {
  console.log("Preparing Bulbul TTS voiceover clips...");
  const client = new SarvamAIClient({ apiSubscriptionKey: SARVAM_API_KEY });
  const assets = {};
  for (const scene of SCENES) {
    const wavPath = path.join(AUDIO_DIR, `${scene.id}.wav`);
    if (!fs.existsSync(wavPath) || fs.statSync(wavPath).size < 1000) {
      await synthesizeWav(client, scene.narration, wavPath, "en-IN");
    }
    const duration = probeDurationSec(wavPath);
    assets[scene.id] = { wavPath, duration };
    console.log(`  ${scene.id}: ${duration.toFixed(2)}s -> ${path.basename(wavPath)}`);
  }

  // Synthesize real spoken recall answer WAV and append trailing silence for fake mic capture
  const rawRecall = path.join(AUDIO_DIR, "saaras-recall-raw.wav");
  const recallWav = path.join(AUDIO_DIR, "saaras-recall-input.wav");
  if (!fs.existsSync(rawRecall) || fs.statSync(rawRecall).size < 1000) {
    await synthesizeWav(client, RECALL_SPOKEN_TEXT, rawRecall, "en-IN");
  }
  if (!fs.existsSync(recallWav) || fs.statSync(recallWav).size < 1000) {
    runBin(
      ffmpegPath,
      [
        "-y",
        "-i",
        rawRecall,
        "-af",
        "apad=pad_dur=2",
        "-ar",
        "16000",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        recallWav,
      ],
      "prepare saaras-recall-input.wav",
    );
  }
  const recallDuration = probeDurationSec(rawRecall);
  console.log(`  saaras-recall-input: ${recallDuration.toFixed(2)}s speech (+2s silence)`);
  return { assets, recallWav, recallDuration };
}

async function installOverlays(page) {
  await page.evaluate(() => {
    if (document.getElementById("gp-demo-style")) return;
    const style = document.createElement("style");
    style.id = "gp-demo-style";
    style.textContent = `
      html { scroll-behavior: smooth !important; }
      #gp-demo-cursor {
        position: fixed;
        top: -40px;
        left: -40px;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2.5px solid #ad4d35;
        background: rgba(173, 77, 53, 0.22);
        box-shadow: 0 2px 10px rgba(25, 40, 39, 0.28);
        pointer-events: none;
        z-index: 2147483647;
        transform: translate(-50%, -50%);
        transition: transform 0.14s ease, background 0.14s ease;
      }
      #gp-demo-cursor.clicking {
        transform: translate(-50%, -50%) scale(0.72);
        background: rgba(173, 77, 53, 0.58);
      }
      .gp-ripple {
        position: fixed;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 2px solid #ad4d35;
        pointer-events: none;
        z-index: 2147483646;
        transform: translate(-50%, -50%);
        animation: gpRippleAnim 0.55s ease-out forwards;
      }
      @keyframes gpRippleAnim {
        0% { transform: translate(-50%, -50%) scale(1); opacity: 0.9; }
        100% { transform: translate(-50%, -50%) scale(4.2); opacity: 0; }
      }
      #gp-demo-badge {
        position: fixed;
        left: 28px;
        bottom: 24px;
        z-index: 2147483640;
        background: rgba(25, 40, 39, 0.94);
        color: #fffdf7;
        border: 1px solid rgba(212, 216, 207, 0.35);
        border-left: 5px solid #ad4d35;
        border-radius: 6px;
        padding: 12px 18px;
        box-shadow: 0 10px 30px rgba(25, 40, 39, 0.28);
        pointer-events: none;
        max-width: 560px;
        transition: opacity 0.25s ease;
        font-family: Georgia, "Times New Roman", serif;
      }
      #gp-demo-badge .gp-badge-title {
        font-size: 18px;
        font-weight: 700;
        letter-spacing: -0.01em;
        line-height: 1.2;
      }
      #gp-demo-badge .gp-badge-sub {
        margin-top: 4px;
        font-family: "Courier New", monospace;
        font-size: 12px;
        color: #e8ede5;
        opacity: 0.92;
      }
      #gp-lang-popover {
        position: fixed;
        top: 84px;
        right: max(24px, calc((100vw - 1160px) / 2));
        z-index: 2147483639;
        width: 460px;
        background: #fffdf7;
        border: 1px solid #d4d8cf;
        border-top: 3px solid #ad4d35;
        border-radius: 6px;
        padding: 14px 16px;
        box-shadow: 0 16px 40px rgba(25, 40, 39, 0.20);
        pointer-events: none;
      }
      #gp-lang-popover .gp-lp-head {
        font-family: "Courier New", monospace;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #ad4d35;
        margin-bottom: 10px;
      }
      #gp-lang-popover .gp-lp-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px 10px;
      }
      #gp-lang-popover .gp-lp-chip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 10px;
        border-radius: 4px;
        border: 1px solid #d4d8cf;
        background: #f3f1e8;
        font-size: 13px;
        color: #192827;
      }
      #gp-lang-popover .gp-lp-chip.active {
        background: #192827;
        color: #fffdf7;
        border-color: #192827;
      }
      #gp-lang-popover .gp-lp-code {
        font-family: "Courier New", monospace;
        font-size: 11px;
        opacity: 0.8;
      }
      #gp-url-pill {
        position: fixed;
        right: 28px;
        bottom: 24px;
        z-index: 2147483640;
        background: #ad4d35;
        color: #ffffff;
        border-radius: 6px;
        padding: 12px 20px;
        font-family: "Courier New", monospace;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.02em;
        box-shadow: 0 10px 30px rgba(25, 40, 39, 0.25);
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.35s ease;
      }
    `;
    document.head.appendChild(style);

    const cursor = document.createElement("div");
    cursor.id = "gp-demo-cursor";
    document.body.appendChild(cursor);

    const badge = document.createElement("div");
    badge.id = "gp-demo-badge";
    badge.innerHTML = `<div class="gp-badge-title"></div><div class="gp-badge-sub"></div>`;
    badge.style.opacity = "0";
    document.body.appendChild(badge);

    const urlPill = document.createElement("div");
    urlPill.id = "gp-url-pill";
    urlPill.textContent = "granthapulse.vercel.app";
    document.body.appendChild(urlPill);
  });
}

async function setBadge(page, title, sub) {
  await page.evaluate(
    ([t, s]) => {
      const el = document.getElementById("gp-demo-badge");
      if (!el) return;
      el.querySelector(".gp-badge-title").textContent = t;
      el.querySelector(".gp-badge-sub").textContent = s;
      el.style.opacity = "1";
    },
    [title, sub],
  );
}

async function setUrlPill(page, visible) {
  await page.evaluate((v) => {
    const el = document.getElementById("gp-url-pill");
    if (el) el.style.opacity = v ? "1" : "0";
  }, visible);
}

async function showLangPopover(page, activeCode = null) {
  await page.evaluate((code) => {
    let pop = document.getElementById("gp-lang-popover");
    const select = document.getElementById("language");
    if (!select) return;
    const items = Array.from(select.options)
      .map((opt) => {
        const [name, langCode] = opt.textContent.split("·").map((x) => x.trim());
        return { value: opt.value, name, code: langCode || opt.value };
      })
      .filter((x) => x.value !== "en-IN");

    if (!pop) {
      pop = document.createElement("div");
      pop.id = "gp-lang-popover";
      document.body.appendChild(pop);
    }
    pop.innerHTML = `
      <div class="gp-lp-head">10 Supported Indian Languages</div>
      <div class="gp-lp-grid">
        ${items
          .map(
            (i) =>
              `<div class="gp-lp-chip ${i.value === code ? "active" : ""}"><span>${i.name}</span><span class="gp-lp-code">${i.code}</span></div>`,
          )
          .join("")}
      </div>
    `;
  }, activeCode);
}

async function hideLangPopover(page) {
  await page.evaluate(() => {
    document.getElementById("gp-lang-popover")?.remove();
  });
}

async function moveCursorToLocator(page, locator, { click = false, steps = 14 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  await sleep(180);
  const box = await locator.boundingBox();
  if (!box) throw new Error("Target element has no bounding box");
  const tx = box.x + box.width / 2;
  const ty = box.y + box.height / 2;
  await page.mouse.move(tx, ty, { steps });
  await page.evaluate(
    ([x, y]) => {
      const c = document.getElementById("gp-demo-cursor");
      if (c) {
        c.style.left = `${x}px`;
        c.style.top = `${y}px`;
      }
    },
    [tx, ty],
  );
  await sleep(180);
  if (click) {
    await page.evaluate(
      ([x, y]) => {
        const c = document.getElementById("gp-demo-cursor");
        if (c) c.classList.add("clicking");
        const r = document.createElement("div");
        r.className = "gp-ripple";
        r.style.left = `${x}px`;
        r.style.top = `${y}px`;
        document.body.appendChild(r);
        setTimeout(() => r.remove(), 600);
        setTimeout(() => c?.classList.remove("clicking"), 160);
      },
      [tx, ty],
    );
    await locator.click();
    await sleep(120);
  }
}

async function assertNoErrorBanner(page, context) {
  const err = page.locator(".error-banner");
  if ((await err.count()) > 0 && (await err.first().isVisible())) {
    const text = (await err.first().textContent())?.trim();
    throw new Error(`Error banner visible during ${context}: ${text}`);
  }
}

async function waitForBusyDone(page, timeoutMs = 45000) {
  await sleep(250);
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const busyCount = await page
      .locator('button[disabled]:has-text("Working"), button.primary[disabled]')
      .count();
    const stillWorking = await page.locator('button:has-text("Working…")').count();
    if (stillWorking === 0 && busyCount === 0) break;
    await sleep(300);
  }
  await sleep(250);
}

async function smoothScrollToY(page, y, durationMs = 700) {
  await page.evaluate(
    ([targetY, dur]) =>
      new Promise((resolve) => {
        const startY = window.scrollY;
        const diff = targetY - startY;
        const start = performance.now();
        function step(now) {
          const t = Math.min(1, (now - start) / dur);
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          window.scrollTo(0, startY + diff * eased);
          if (t < 1) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      }),
    [y, durationMs],
  );
}

async function holdUntil(sceneStartWall, minDurationSec, extraMs = 0) {
  const elapsedMs = Date.now() - sceneStartWall;
  const targetMs = Math.ceil(minDurationSec * 1000) + extraMs;
  if (elapsedMs < targetMs) {
    await sleep(targetMs - elapsedMs);
  }
}

async function recordDemo(voiceAssets, recallWav, recallDuration) {
  // Clean old raw videos
  for (const f of fs.readdirSync(VIDEO_DIR)) {
    fs.unlinkSync(path.join(VIDEO_DIR, f));
  }

  const executablePath = findChromiumExecutable();
  console.log(`Launching Chromium: ${executablePath ?? "default"}`);
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${recallWav}`,
      "--autoplay-policy=no-user-gesture-required",
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    permissions: ["microphone"],
    recordVideo: {
      dir: VIDEO_DIR,
      size: { width: 1920, height: 1080 },
    },
  });

  const page = await context.newPage();
  const videoStart = Date.now();
  const timeline = [];
  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(err.message));

  const markScene = async (sceneIdx) => {
    const s = SCENES[sceneIdx];
    const startSec = (Date.now() - videoStart) / 1000;
    const wall = Date.now();
    await setBadge(page, s.badge, s.sub);
    timeline.push({ ...s, startSec, wall });
    console.log(`[${startSec.toFixed(1)}s] ${s.id}: ${s.badge}`);
    return wall;
  };

  try {
    console.log(`Navigating to ${APP_URL} ...`);
    await page.goto(APP_URL, { waitUntil: "networkidle", timeout: 45000 });
    await installOverlays(page);
    await sleep(600);

    // ------------------------------------------------------------------
    // SCENE 1: Intro & 1-Click Judge Demo (Sarvam 105B + initial pipeline)
    // ------------------------------------------------------------------
    const s1Wall = await markScene(0);
    await sleep(1600);
    const demoBtn = page.locator('button.primary:has-text("1-Click Judge Demo")');
    await moveCursorToLocator(page, demoBtn, { click: true });

    // Wait for real Study Guide + Translation + Bulbul Audio to complete (retry once if transient 502)
    await page.waitForSelector(".guide-content", { timeout: 40000 }).catch(async () => {
      await assertNoErrorBanner(page, "Scene 1 first attempt").catch(async () => {
        console.log("Retrying 1-Click Judge Demo once after transient error...");
        await moveCursorToLocator(page, demoBtn, { click: true });
        await page.waitForSelector(".guide-content", { timeout: 40000 });
      });
    });
    // Wait for the whole 1-Click Judge Demo (105B + Mayura + Bulbul) to finish
    await waitForBusyDone(page, 45000);
    await assertNoErrorBanner(page, "Scene 1 (1-Click Judge Demo)");

    await smoothScrollToY(page, 310, 700);
    await sleep(2200);
    timeline[0].qaSec = (Date.now() - videoStart) / 1000;
    await holdUntil(s1Wall, voiceAssets.scene1.duration, 900);
    timeline[0].endSec = (Date.now() - videoStart) / 1000;

    // ------------------------------------------------------------------
    // SCENE 2: 10 Indian Languages & Audio Narration (Mayura + Bulbul)
    // ------------------------------------------------------------------
    const s2Wall = await markScene(1);
    await smoothScrollToY(page, 0, 500);
    const langSelect = page.locator("#language");
    await moveCursorToLocator(page, langSelect, { click: false });
    await showLangPopover(page, "hi-IN");
    await sleep(2800);

    // Toggle Roman transliteration briefly on Hindi so judges see transliteration
    await hideLangPopover(page);
    await smoothScrollToY(page, 330, 500);
    const scriptSelect = page.locator('select[aria-label="Transliteration"]');
    await moveCursorToLocator(page, scriptSelect, { click: false });
    await scriptSelect.selectOption("roman");
    const translateBtn = page.locator('button:has-text("Translate")');
    await moveCursorToLocator(page, translateBtn, { click: true });
    await waitForBusyDone(page, 30000);
    await assertNoErrorBanner(page, "Scene 2 (Hindi Roman transliteration)");
    await sleep(2600);

    // Switch back to native script & Odia (or-IN), translate, and narrate with Bulbul
    await smoothScrollToY(page, 0, 450);
    await showLangPopover(page, "or-IN");
    await langSelect.selectOption("or-IN");
    await sleep(1600);
    await hideLangPopover(page);

    await smoothScrollToY(page, 330, 450);
    await scriptSelect.selectOption("");
    await moveCursorToLocator(page, translateBtn, { click: true });
    await waitForBusyDone(page, 30000);
    await assertNoErrorBanner(page, "Scene 2 (Odia Mayura translation)");
    await sleep(1200);

    const narrateBtn = page.locator('button:has-text("Narrate Bulbul")');
    await moveCursorToLocator(page, narrateBtn, { click: true });
    await waitForBusyDone(page, 35000);
    await assertNoErrorBanner(page, "Scene 2 (Odia Bulbul TTS)");
    await page.waitForSelector("audio.audio-player", { timeout: 20000 });
    await sleep(2200);
    timeline[1].qaSec = (Date.now() - videoStart) / 1000;
    await holdUntil(s2Wall, voiceAssets.scene2.duration, 900);
    timeline[1].endSec = (Date.now() - videoStart) / 1000;

    // ------------------------------------------------------------------
    // SCENE 3: Voice & Active Recall (Saaras + Sarvam Prism)
    // ------------------------------------------------------------------
    const s3Wall = await markScene(2);
    // Switch language to English for the English spoken recall clip so Saaras transcribes accurately
    await smoothScrollToY(page, 0, 450);
    await langSelect.selectOption("en-IN");
    const recallTab = page.locator('nav.tabs button:has-text("Voice & Active Recall")');
    await moveCursorToLocator(page, recallTab, { click: true });
    await smoothScrollToY(page, 280, 500);
    await sleep(900);

    // Record real Bulbul WAV through browser MediaRecorder -> live /api/stt (Saaras)
    const recordBtn = page.locator("button.record-button");
    await moveCursorToLocator(page, recordBtn, { click: true });
    const recordMs = Math.min(8000, Math.max(4500, Math.ceil(recallDuration * 1000) + 400));
    console.log(`  Recording real browser audio for ${(recordMs / 1000).toFixed(1)}s...`);
    await sleep(recordMs);
    const stopBtn = page.locator('button.record-button:has-text("Stop recording")');
    await moveCursorToLocator(page, stopBtn, { click: true });

    // Wait for Saaras transcript to populate textarea
    await waitForBusyDone(page, 35000);
    await assertNoErrorBanner(page, "Scene 3 (Saaras STT)");
    let transcript = (await page.locator("#recall-answer").inputValue()).trim();
    console.log(`  Saaras transcript (${transcript.length} chars): "${transcript.slice(0, 80)}..."`);
    if (!transcript) {
      throw new Error("Saaras returned an empty transcript from fake mic capture.");
    }
    await sleep(1600);

    // Click Grade Mastery (Sarvam Prism)
    const gradeBtn = page.locator('button.primary:has-text("Grade Mastery")');
    await moveCursorToLocator(page, gradeBtn, { click: true });
    await page.waitForSelector(".probability-bars", { timeout: 30000 });
    await waitForBusyDone(page, 20000);
    await assertNoErrorBanner(page, "Scene 3 (Sarvam Prism)");
    await sleep(2800);
    timeline[2].qaSec = (Date.now() - videoStart) / 1000;
    await holdUntil(s3Wall, voiceAssets.scene3.duration, 900);
    timeline[2].endSec = (Date.now() - videoStart) / 1000;

    // ------------------------------------------------------------------
    // SCENE 4: Cross-Book Connections (Token Factory)
    // ------------------------------------------------------------------
    const s4Wall = await markScene(3);
    const connTab = page.locator('nav.tabs button:has-text("Cross-Book Connections")');
    await moveCursorToLocator(page, connTab, { click: true });
    await smoothScrollToY(page, 280, 500);
    const searchInput = page.locator(".search-box textarea");
    await moveCursorToLocator(page, searchInput, { click: true });
    await searchInput.fill(
      "How do Marcus Aurelius and Tagore both frame attention and inner freedom?",
    );
    await sleep(700);
    const searchBtn = page.locator('.search-box button.primary:has-text("Search all chapters")');
    await moveCursorToLocator(page, searchBtn, { click: true });
    await page.waitForSelector(".search-answer", { timeout: 45000 });
    await waitForBusyDone(page, 45000);
    await assertNoErrorBanner(page, "Scene 4 (Token Factory)");
    await smoothScrollToY(page, 420, 650);
    await sleep(2600);
    timeline[3].qaSec = (Date.now() - videoStart) / 1000;
    await holdUntil(s4Wall, voiceAssets.scene4.duration, 900);
    timeline[3].endSec = (Date.now() - videoStart) / 1000;

    // ------------------------------------------------------------------
    // SCENE 5: Live Proof of Depth (Sarvam Engine Inspector + Wrap-up)
    // ------------------------------------------------------------------
    const s5Wall = await markScene(4);
    const inspectorSummary = page.locator("details.engine-inspector summary");
    await moveCursorToLocator(page, inspectorSummary, { click: true });
    await sleep(700);
    const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await smoothScrollToY(page, Math.max(0, docHeight - 1080), 800);
    await setUrlPill(page, true);

    const loggedProducts = await page.evaluate(() =>
      Array.from(document.querySelectorAll(".inspector-row strong")).map((el) =>
        el.textContent?.trim(),
      ),
    );
    console.log("  Inspector products logged:", loggedProducts.join(", "));
    const expected = [
      "Sarvam 105B",
      "Mayura",
      "Bulbul",
      "Saaras",
      "Sarvam Prism",
      "Token Factory",
    ];
    for (const p of expected) {
      if (!loggedProducts.includes(p)) {
        throw new Error(`Engine Inspector is missing product: ${p}`);
      }
    }

    await sleep(2400);
    timeline[4].qaSec = (Date.now() - videoStart) / 1000;
    await holdUntil(s5Wall, voiceAssets.scene5.duration, 3000);
    timeline[4].endSec = (Date.now() - videoStart) / 1000;

    console.log(`Console errors captured: ${consoleErrors.length}`);
    if (consoleErrors.length > 0) {
      console.log("  Console errors:", consoleErrors);
    }

    const rawVideo = page.video();
    await context.close();
    const rawVideoPath = await rawVideo.path();
    await browser.close();

    return { rawVideoPath, timeline, loggedProducts, consoleErrors };
  } catch (err) {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    throw err;
  }
}

function writeSrt(timeline, voiceAssets) {
  const lines = [];
  timeline.forEach((entry, idx) => {
    const start = entry.startSec;
    const end = start + voiceAssets[entry.id].duration;
    lines.push(String(idx + 1));
    lines.push(`${formatSrtTime(start)} --> ${formatSrtTime(end)}`);
    lines.push(entry.narration);
    lines.push("");
  });
  fs.writeFileSync(OUTPUT_SRT, lines.join("\n"), "utf8");
  console.log(`Wrote captions: ${OUTPUT_SRT}`);
}

function encodeFinalMp4(rawVideoPath, timeline, voiceAssets) {
  console.log("Encoding final 1080p MP4 with synced Sarvam Bulbul voiceover...");
  const inputs = ["-y", "-i", rawVideoPath];
  const filterParts = [];
  const mixInputs = [];

  timeline.forEach((entry, i) => {
    const wavPath = voiceAssets[entry.id].wavPath;
    inputs.push("-i", wavPath);
    const delayMs = Math.max(0, Math.round(entry.startSec * 1000));
    filterParts.push(
      `[${i + 1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[vo${i}]`,
    );
    mixInputs.push(`[vo${i}]`);
  });

  // Also add soft subtitle track
  inputs.push("-i", OUTPUT_SRT);
  const srtIndex = timeline.length + 1;

  filterParts.push(
    `${mixInputs.join("")}amix=inputs=${timeline.length}:duration=longest:dropout_transition=0:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo[aout]`,
  );

  const args = [
    ...inputs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "0:v",
    "-map",
    "[aout]",
    "-map",
    `${srtIndex}:s`,
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "20",
    "-r",
    "30",
    "-s",
    "1920x1080",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-c:s",
    "mov_text",
    "-metadata:s:s:0",
    "language=eng",
    "-movflags",
    "+faststart",
    "-shortest",
    OUTPUT_MP4,
  ];

  // Ensure video is never shorter than the final narration + hold: drop -shortest and pad video if needed
  const shortestIdx = args.indexOf("-shortest");
  if (shortestIdx !== -1) args.splice(shortestIdx, 1);

  runBin(ffmpegPath, args, "ffmpeg final encode");
  console.log(`Encoded: ${OUTPUT_MP4}`);
}

function validateAndExtractQaFrames(timeline) {
  const probeJson = runBin(
    ffprobePath,
    [
      "-v",
      "error",
      "-print_format",
      "json",
      "-show_format",
      "-show_streams",
      OUTPUT_MP4,
    ],
    "ffprobe final mp4",
  );
  const probe = JSON.parse(probeJson);
  const vStream = probe.streams.find((s) => s.codec_type === "video");
  const aStream = probe.streams.find((s) => s.codec_type === "audio");
  const duration = Number.parseFloat(probe.format.duration);
  const sizeBytes = fs.statSync(OUTPUT_MP4).size;

  console.log("\n=== FFPROBE VALIDATION ===");
  console.log(`Resolution:  ${vStream.width}x${vStream.height}`);
  console.log(`Duration:    ${duration.toFixed(2)}s`);
  console.log(`Video codec: ${vStream.codec_name} (${vStream.pix_fmt}, ${vStream.r_frame_rate})`);
  console.log(`Audio codec: ${aStream.codec_name} (${aStream.sample_rate}Hz, ${aStream.channels}ch)`);
  console.log(`File size:   ${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`);

  // Extract 6 QA frames: one per scene + final URL hold frame
  const qaTimes = [
    timeline[0].qaSec ?? timeline[0].startSec + 6,
    timeline[1].qaSec ?? timeline[1].startSec + 10,
    timeline[2].qaSec ?? timeline[2].startSec + 12,
    timeline[3].qaSec ?? timeline[3].startSec + 10,
    timeline[4].qaSec ?? timeline[4].startSec + 6,
    Math.max(0, duration - 1.2),
  ];

  const qaFrames = [];
  for (let i = 0; i < qaTimes.length; i += 1) {
    const t = Math.max(0, Math.min(duration - 0.2, qaTimes[i]));
    const framePath = path.join(ARTIFACTS_DIR, `qa-frame-${i + 1}.png`);
    runBin(
      ffmpegPath,
      ["-y", "-ss", t.toFixed(2), "-i", OUTPUT_MP4, "-frames:v", "1", framePath],
      `extract qa-frame-${i + 1}.png`,
    );
    qaFrames.push({ frame: `qa-frame-${i + 1}.png`, timestamp_s: Number(t.toFixed(2)) });
    console.log(`  Extracted ${path.basename(framePath)} at ${t.toFixed(2)}s`);
  }

  return { probe: { width: vStream.width, height: vStream.height, duration, vCodec: vStream.codec_name, aCodec: aStream.codec_name, pixFmt: vStream.pix_fmt, sizeBytes }, qaFrames };
}

async function main() {
  const { assets, recallWav, recallDuration } = await generateVoiceAssets();
  const { rawVideoPath, timeline, loggedProducts, consoleErrors } = await recordDemo(
    assets,
    recallWav,
    recallDuration,
  );
  writeSrt(timeline, assets);
  encodeFinalMp4(rawVideoPath, timeline, assets);
  const validation = validateAndExtractQaFrames(timeline);
  fs.writeFileSync(
    META_JSON,
    JSON.stringify({ timeline, loggedProducts, consoleErrors, validation }, null, 2),
    "utf8",
  );
  console.log("\nDemo recording complete!");
}

main().catch((err) => {
  console.error("RECORDING FAILED:", err);
  process.exit(1);
});
