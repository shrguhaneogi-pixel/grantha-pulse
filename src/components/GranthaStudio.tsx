"use client";

import { useEffect, useRef, useState } from "react";
import EngineInspector, {
  type InspectorEvent,
} from "@/components/EngineInspector";
import { MarkdownPlan } from "@/components/MarkdownPlan";
import { VoiceRecallCall } from "@/components/VoiceRecallCall";
import { sampleChapters } from "@/data/samples";
import {
  languageOptions,
  languages,
  type LanguageCode,
} from "@/lib/languages";

function resolveLanguage(value?: string | null): LanguageCode {
  if (value && (languages as readonly string[]).includes(value)) {
    return value as LanguageCode;
  }
  return "en-IN";
}

export interface GranthaStudioProps {
  initialLanguage?: string;
}

type StudyGuide = {
  digest: string[];
  questions: string[];
  key_terms: { term: string; meaning: string }[];
};

type Grade = {
  calibrated: Record<string, number>;
  selected_level: string;
  next_review: string;
};

type MarginNote = {
  id: string;
  markdown: string;
  language: string;
  timestamp: string;
};

export function GranthaStudio({ initialLanguage }: GranthaStudioProps) {
  const validInitialLanguage = resolveLanguage(initialLanguage);
  const [tab, setTab] = useState("read");
  const [language, setLanguage] = useState<LanguageCode>(validInitialLanguage);
  const [prevInitialLanguage, setPrevInitialLanguage] =
    useState<LanguageCode>(validInitialLanguage);

  if (validInitialLanguage !== prevInitialLanguage) {
    setPrevInitialLanguage(validInitialLanguage);
    setLanguage(validInitialLanguage);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
  const [sampleId, setSampleId] = useState(sampleChapters[0].id);
  const [customText, setCustomText] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [guide, setGuide] = useState<StudyGuide | null>(null);
  const [audio, setAudio] = useState("");
  const [clonedAudio, setClonedAudio] = useState("");
  const [clonedVoiceInfo, setClonedVoiceInfo] = useState("");
  const [answer, setAnswer] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [notes, setNotes] = useState<MarginNote[]>([]);
  const [coworkPlan, setCoworkPlan] = useState("");
  const [coworkMeta, setCoworkMeta] = useState("");
  const [searchQuestion, setSearchQuestion] = useState("");
  const [searchAnswer, setSearchAnswer] = useState("");
  const [mode, setMode] = useState("formal");
  const [outputScript, setOutputScript] = useState("");
  const [events, setEvents] = useState<InspectorEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const dictateRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const dictateChunksRef = useRef<Blob[]>([]);

  const selectedSample =
    sampleChapters.find((chapter) => chapter.id === sampleId) ??
    sampleChapters[0];
  const sourceText = customText.trim() || selectedSample.text;

  function addTelemetry(payload: unknown) {
    if (
      typeof payload === "object" &&
      payload !== null &&
      "telemetry" in payload
    ) {
      setEvents((current) => [
        (payload as { telemetry: InspectorEvent }).telemetry,
        ...current,
      ]);
    }
  }

  async function apiPost<T>(
    path: string,
    body: BodyInit | Record<string, unknown>,
  ): Promise<T> {
    const response = await fetch(path, {
      method: "POST",
      headers:
        body instanceof FormData
          ? undefined
          : { "Content-Type": "application/json" },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
    const payload = (await response.json()) as T & {
      error?: string;
      telemetry?: InspectorEvent;
    };
    addTelemetry(payload);
    if (!response.ok) throw new Error(payload.error ?? "Request failed");
    return payload;
  }

  async function translateText(text: string) {
    if (language === "en-IN") {
      setTranslatedText(text);
      return;
    }
    const result = await apiPost<{ translated_text: string }>(
      "/api/translate",
      {
        text,
        source_language: "en-IN",
        target_language: language,
        mode,
        output_script: outputScript || null,
      },
    );
    setTranslatedText(result.translated_text);
  }

  async function generateGuide(text: string) {
    const result = await apiPost<StudyGuide & { telemetry: InspectorEvent }>(
      "/api/study-guide",
      { text, language },
    );
    setGuide({
      digest: result.digest,
      questions: result.questions,
      key_terms: result.key_terms,
    });
  }

  async function narrate(text: string) {
    const result = await apiPost<{
      audio_base64: string;
      content_type: string;
    }>("/api/tts", { text, language });
    setAudio(`data:${result.content_type};base64,${result.audio_base64}`);
  }

  async function runDemo() {
    setBusy(true);
    setError("");
    setCustomText("");
    setSampleId(sampleChapters[0].id);
    setTranslatedText("");
    setGuide(null);
    setAudio("");
    try {
      await generateGuide(sampleChapters[0].text);
      await translateText(sampleChapters[0].text);
      await narrate(
        `${sampleChapters[0].title}. ${sampleChapters[0].text.slice(0, 500)}`,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The judge demo could not complete.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runAction(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The Sarvam request failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  function changeLanguage(value: string) {
    const nextLang = resolveLanguage(value);
    setLanguage(nextLang);
    setPrevInitialLanguage(nextLang);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        `/?lang=${encodeURIComponent(nextLang)}`,
      );
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        const form = new FormData();
        form.append("audio", blob, "recall.webm");
        form.append("language", language);
        form.append("mode", "transcribe");
        form.append(
          "keyterms",
          JSON.stringify(
            guide?.key_terms.map((item) => item.term).slice(0, 50) ?? [],
          ),
        );
        try {
          setBusy(true);
          const result = await apiPost<{ transcript: string }>("/api/stt", form);
          setAnswer(result.transcript);
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Recording could not be transcribed.",
          );
        } finally {
          setBusy(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access is unavailable.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  }

  async function parseDocument(useSample: boolean) {
    const form = new FormData();
    form.append("language", "en-IN");
    if (useSample) {
      form.append("use_sample", "true");
    } else if (docFile) {
      form.append("file", docFile, docFile.name);
    } else {
      throw new Error("Choose a PDF or image file first, or load the sample PDF.");
    }
    const result = await apiPost<{
      markdown: string;
      title: string;
      pages: number;
    }>("/api/doc-ai/parse", form);
    setCustomText(result.markdown);
    setDocTitle(`${result.title} (${result.pages} page${result.pages === 1 ? "" : "s"})`);
    setTranslatedText("");
    setGuide(null);
    setAudio("");
    setTab("read");
  }

  async function startDictation() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      dictateChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) dictateChunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(dictateChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const form = new FormData();
        form.append("audio", blob, "margin-note.webm");
        form.append("language", language);
        form.append(
          "vocabulary",
          JSON.stringify(guide?.key_terms ?? []),
        );
        try {
          setBusy(true);
          setError("");
          const result = await apiPost<{ note_markdown: string }>(
            "/api/dictate",
            form,
          );
          if (result.note_markdown) {
            setNotes((current) => [
              {
                id: `${Date.now()}`,
                markdown: result.note_markdown,
                language,
                timestamp: new Date().toLocaleTimeString(),
              },
              ...current,
            ]);
          }
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Margin note dictation failed.",
          );
        } finally {
          setBusy(false);
        }
      };
      dictateRecorderRef.current = recorder;
      recorder.start();
      setDictating(true);
    } catch {
      setError("Microphone access is unavailable.");
    }
  }

  function stopDictation() {
    if (dictateRecorderRef.current?.state === "recording") {
      dictateRecorderRef.current.stop();
    }
    setDictating(false);
  }

  async function cloneAndNarrate(useSample: boolean) {
    const summaryText =
      guide && guide.digest.length > 0
        ? guide.digest.join(" ")
        : sourceText.slice(0, 650);
    const form = new FormData();
    form.append("text", summaryText);
    form.append("language", language);
    if (useSample) {
      form.append("use_sample", "true");
    } else if (voiceFile) {
      form.append("audio", voiceFile, voiceFile.name);
    } else {
      throw new Error("Upload a reference voice clip or use the sample narrator.");
    }
    const result = await apiPost<{
      audio_base64: string;
      content_type: string;
      voice_id: string;
      cached_voice: boolean;
    }>("/api/studio/voice-clone", form);
    setClonedAudio(`data:${result.content_type};base64,${result.audio_base64}`);
    setClonedVoiceInfo(
      `${result.cached_voice ? "Cached sample voice" : "Cloned voice"} · ${result.voice_id.slice(0, 14)}…`,
    );
  }

  async function compileRetentionPlan() {
    const result = await apiPost<{
      session_id: string;
      agent_id: string;
      plan_markdown: string;
      status: string;
    }>("/api/cowork/digest", {
      chapterTitle: docTitle || selectedSample.title,
      digest: guide?.digest ?? [sourceText.slice(0, 500)],
      keyTerms: guide?.key_terms ?? [],
      prismResults: grade
        ? {
            selected_level: grade.selected_level,
            next_review: grade.next_review,
          }
        : undefined,
      marginNotes: notes.map((note) => note.markdown),
      language,
    });
    setCoworkPlan(result.plan_markdown);
    setCoworkMeta(
      `Agent ${result.agent_id.slice(0, 14)}… · Session ${result.session_id.slice(0, 14)}…`,
    );
  }

  function downloadRetentionPlan() {
    if (!coworkPlan) return;
    const blob = new Blob([coworkPlan], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `granthapulse-retention-plan-${language}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">G</span>
          <span>GranthaPulse</span>
        </div>
        <div className="language-control">
          <label htmlFor="language">Reading language</label>
          <select
            id="language"
            value={language}
            onChange={(event) => changeLanguage(event.target.value)}
          >
            {languageOptions.map(({ code, name }) => (
              <option key={code} value={code}>
                {name} · {code}
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="hero content-width">
        <p className="eyebrow">Active recall reading studio</p>
        <h1>Read deeply.<br />Remember what matters.</h1>
        <div className="demo-row">
          <select
            aria-label="Sample chapter"
            value={sampleId}
            onChange={(event) => {
              setSampleId(event.target.value);
              setCustomText("");
              setTranslatedText("");
              setGuide(null);
            }}
          >
            {sampleChapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.title}
              </option>
            ))}
          </select>
          <button
            className="button primary"
            type="button"
            onClick={runDemo}
            disabled={busy}
          >
            {busy ? "Working…" : "1-Click Judge Demo"}
          </button>
        </div>
      </section>

      {error && (
        <p className="error-banner content-width" role="alert">
          {error}
        </p>
      )}

      <nav className="tabs content-width" aria-label="Reading workspace">
        {[
          ["read", "Read & Listen"],
          ["recall", "Voice & Active Recall"],
          ["studio", "Docs, Dictate & Voice Studio"],
          ["connections", "Cross-Book Connections"],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "read" && (
        <section className="workspace content-width">
          <article className="reading-column">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                  {docTitle ? "Document AI import" : selectedSample.author}
                </p>
                <h2>{docTitle || selectedSample.title}</h2>
              </div>
              <span className="theme-tag">
                {docTitle ? "Document AI parsed" : selectedSample.theme}
              </span>
            </div>
            <div className="doc-quick-bar">
              <button
                className="button secondary"
                type="button"
                disabled={busy}
                onClick={() => runAction(() => parseDocument(true))}
              >
                Load Sample PDF (Document AI)
              </button>
              <span className="doc-hint">
                Parses a bundled 1-page PDF straight into the reader.
              </span>
            </div>
            <label className="custom-label" htmlFor="custom-chapter">
              Or paste a custom chapter
            </label>
            <textarea
              id="custom-chapter"
              value={customText}
              onChange={(event) => {
                setCustomText(event.target.value);
                if (!event.target.value.trim()) setDocTitle("");
              }}
              placeholder="Paste chapter text here"
              rows={4}
            />
            <div className="translation-controls">
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value)}
                aria-label="Translation tone"
              >
                <option value="formal">Formal</option>
                <option value="modern-colloquial">Modern colloquial</option>
                <option value="code-mixed">Code-mixed</option>
              </select>
              <select
                value={outputScript}
                onChange={(event) => setOutputScript(event.target.value)}
                aria-label="Transliteration"
              >
                <option value="">Native script</option>
                <option value="roman">Roman script</option>
                <option value="fully-native">Fully native</option>
              </select>
              <button
                className="button secondary"
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() => translateText(sourceText))
                }
              >
                Translate
              </button>
            </div>
            <div className="text-columns">
              <div>
                <h3>Original · English</h3>
                <p>{sourceText}</p>
              </div>
              <div>
                <h3>
                  {languageOptions.find((option) => option.code === language)?.name} · {language}
                </h3>
                {translatedText ? (
                  <p>{translatedText}</p>
                ) : (
                  <p className="placeholder">Choose Translate to begin.</p>
                )}
              </div>
            </div>
          </article>

          <aside className="guide-column">
            <p className="eyebrow">Sarvam 105B</p>
            <h2>Active-recall guide</h2>
            <div className="guide-actions">
              <button
                className="button secondary"
                type="button"
                disabled={busy}
                onClick={() => runAction(() => generateGuide(sourceText))}
              >
                Generate guide
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={busy || !guide}
                onClick={() =>
                  runAction(() =>
                    narrate(
                      [
                        ...(guide?.digest ?? []),
                        ...(guide?.questions ?? []),
                      ].join(" "),
                    ),
                  )
                }
              >
                Narrate Bulbul
              </button>
            </div>
            {guide ? (
              <div className="guide-content">
                <h3>Three-point digest</h3>
                <ol>
                  {guide.digest.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ol>
                <h3>Socratic recall</h3>
                <ol>
                  {guide.questions.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ol>
                <h3>Key terms</h3>
                {guide.key_terms.map((item, index) => (
                  <p key={index}>
                    <strong>{item.term}</strong> — {item.meaning}
                  </p>
                ))}
              </div>
            ) : (
              <p className="placeholder">A guided recall structure will appear here.</p>
            )}
            {audio && (
              <audio className="audio-player" controls src={audio}>
                Audio playback is unavailable.
              </audio>
            )}
          </aside>
        </section>
      )}

      {tab === "recall" && (
        <section className="recall-grid content-width">
          <article className="recall-card">
            <p className="eyebrow">Saaras speech recall</p>
            <h2>Answer in your own words</h2>
            <div className="record-controls">
              <button
                className={`record-button ${recording ? "recording" : ""}`}
                type="button"
                onClick={recording ? stopRecording : startRecording}
                disabled={busy && !recording}
              >
                {recording ? "Stop recording" : "Record Answer"}
              </button>
              <span>{recording ? "Listening…" : "Microphone ready"}</span>
            </div>
            <label htmlFor="recall-answer">Typed or transcribed recall</label>
            <textarea
              id="recall-answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              rows={8}
              placeholder="Explain what you remember without looking back."
            />
            <button
              className="button primary"
              type="button"
              disabled={busy || !answer.trim()}
              onClick={() =>
                runAction(async () => {
                  const result = await apiPost<Grade>(
                    "/api/prism/grade",
                    { source: sourceText, answer, language },
                  );
                  setGrade(result);
                })
              }
            >
              Grade Mastery
            </button>
          </article>
          <aside className="grade-card">
            <p className="eyebrow">Sarvam Prism</p>
            <h2>Calibrated mastery</h2>
            {grade ? (
              <>
                <div className="probability-bars">
                  {Object.entries(grade.calibrated).map(([level, probability]) => (
                    <div className="probability-row" key={level}>
                      <span>{level}</span>
                      <div className="probability-track">
                        <div
                          className="probability-fill"
                          style={{ width: `${probability * 100}%` }}
                        />
                      </div>
                      <strong>{Math.round(probability * 100)}%</strong>
                    </div>
                  ))}
                </div>
                <p className="grade-result">
                  Selected level: <strong>{grade.selected_level}</strong>
                </p>
                <p className="review-result">
                  Next review: <strong>{grade.next_review}</strong>
                </p>
              </>
            ) : (
              <p className="placeholder">
                A five-level probability distribution and spaced-review date will appear here.
              </p>
            )}
          </aside>
          <VoiceRecallCall
            chapterTitle={docTitle || selectedSample.title}
            chapterExcerpt={sourceText}
            language={language}
            onLogEvent={(event) => setEvents((current) => [event, ...current])}
          />
        </section>
      )}

      {tab === "studio" && (
        <section className="studio-grid content-width">
          <article className="studio-card">
            <p className="eyebrow">Document AI · sarvam-vision-v1</p>
            <h2>Parse book PDF or page image</h2>
            <p className="studio-desc">
              Extract structured Markdown from a scanned page or PDF and load it directly into the reader so 105B, Mayura, Bulbul, Saaras, and Prism operate on it immediately.
            </p>
            <label className="custom-label" htmlFor="doc-upload">
              Upload PDF, PNG, or JPEG
            </label>
            <input
              id="doc-upload"
              className="file-input"
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={(event) => setDocFile(event.target.files?.[0] ?? null)}
            />
            <div className="guide-actions">
              <button
                className="button primary"
                type="button"
                disabled={busy || !docFile}
                onClick={() => runAction(() => parseDocument(false))}
              >
                Parse uploaded file
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={busy}
                onClick={() => runAction(() => parseDocument(true))}
              >
                1-Click Sample PDF
              </button>
            </div>
          </article>

          <article className="studio-card">
            <p className="eyebrow">Dictate · dictate-v1</p>
            <h2>Spoken margin notes</h2>
            <p className="studio-desc">
              Speak rough notes aloud. Active chapter key terms are passed as vocabulary so Dictate returns clean Markdown margin annotations.
            </p>
            <div className="record-controls">
              <button
                className={`record-button ${dictating ? "recording" : ""}`}
                type="button"
                onClick={dictating ? stopDictation : startDictation}
                disabled={busy && !dictating}
              >
                {dictating ? "Stop dictation" : "Dictate margin note"}
              </button>
              <span>{dictating ? "Listening…" : `${guide?.key_terms.length ?? 0} terms loaded`}</span>
            </div>
            {notes.length > 0 ? (
              <div className="notes-list">
                {notes.map((note) => (
                  <div className="note-item" key={note.id}>
                    <span className="note-meta">
                      {note.language} · {note.timestamp}
                    </span>
                    <p>{note.markdown}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="placeholder">Pinned Markdown annotations will appear here.</p>
            )}
          </article>

          <article className="studio-card studio-card-wide">
            <p className="eyebrow">Content Studio · Instant Voice Cloning</p>
            <h2>Narrate summary in a cloned voice</h2>
            <p className="studio-desc">
              Upload a short single-speaker reference clip (5–15s WAV/MP3) or use the bundled sample narrator to narrate the active chapter&apos;s 3-point digest in <strong>{language}</strong>. The sample narrator&apos;s <code>voice_id</code> is cached in memory to avoid recreating voices.
            </p>
            <label className="custom-label" htmlFor="voice-upload">
              Optional custom reference clip (WAV/MP3)
            </label>
            <input
              id="voice-upload"
              className="file-input"
              type="file"
              accept="audio/wav,audio/mpeg,audio/mp3,audio/ogg,audio/flac"
              onChange={(event) => setVoiceFile(event.target.files?.[0] ?? null)}
            />
            <div className="guide-actions">
              <button
                className="button primary"
                type="button"
                disabled={busy}
                onClick={() => runAction(() => cloneAndNarrate(true))}
              >
                1-Click Sample Voice Clone
              </button>
              <button
                className="button secondary"
                type="button"
                disabled={busy || !voiceFile}
                onClick={() => runAction(() => cloneAndNarrate(false))}
              >
                Clone uploaded voice
              </button>
            </div>
            {clonedVoiceInfo && (
              <p className="voice-meta">{clonedVoiceInfo}</p>
            )}
            {clonedAudio && (
              <audio className="audio-player" controls src={clonedAudio}>
                Audio playback is unavailable.
              </audio>
            )}
          </article>
        </section>
      )}

      {tab === "connections" && (
        <section className="connections content-width">
          <div className="connection-heading">
            <p className="eyebrow">Token Factory</p>
            <h2>Cross-book connections</h2>
            <p>
              Ask one conceptual question across Marcus Aurelius, Panchatantra,
              and Tagore.
            </p>
          </div>
          <div className="search-box">
            <textarea
              value={searchQuestion}
              onChange={(event) => setSearchQuestion(event.target.value)}
              rows={3}
              placeholder="How do attention, trust, and joy shape a deliberate life?"
            />
            <button
              className="button primary"
              type="button"
              disabled={busy || !searchQuestion.trim()}
              onClick={() =>
                runAction(async () => {
                  const result = await apiPost<{ answer: string }>(
                    "/api/token-factory/search",
                    { question: searchQuestion, language },
                  );
                  setSearchAnswer(result.answer);
                })
              }
            >
              Search all chapters
            </button>
          </div>
          {searchAnswer && (
            <article className="search-answer">
              <h3>Grounded synthesis</h3>
              <p>{searchAnswer}</p>
            </article>
          )}
        </section>
      )}

      <section className="cowork-section content-width">
        <article className="cowork-card">
          <div className="cowork-header">
            <div>
              <p className="eyebrow">Cowork / Managed Agents</p>
              <h2>Reading Coach (Cowork)</h2>
            </div>
            <div className="cowork-actions">
              <button
                className="button primary"
                type="button"
                disabled={busy}
                onClick={() => runAction(compileRetentionPlan)}
              >
                {busy ? "Compiling…" : "Compile Retention Plan"}
              </button>
              {coworkPlan && (
                <button
                  className="button secondary"
                  type="button"
                  onClick={downloadRetentionPlan}
                >
                  Download .md
                </button>
              )}
            </div>
          </div>
          <p className="studio-desc">
            Runs a persistent Sarvam Managed Agent (<code>GranthaPulse Study Coach</code>) to compile a 3-section Reading Retention Plan &amp; spaced-review schedule in <strong>{language}</strong> using your active chapter, digest, key terms, Prism mastery score, and margin notes.
          </p>
          {coworkMeta && <p className="voice-meta">{coworkMeta}</p>}
          {coworkPlan ? (
            <MarkdownPlan markdown={coworkPlan} />
          ) : (
            <p className="placeholder">
              Click &ldquo;Compile Retention Plan&rdquo; to generate a downloadable Markdown study schedule.
            </p>
          )}
        </article>
      </section>

      <section className="inspector-section content-width">
        <EngineInspector events={events} />
      </section>
    </main>
  );
}
