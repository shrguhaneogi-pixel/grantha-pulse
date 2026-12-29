"use client";

import Link from "next/link";
import {
  ArrowLeft,
  AudioLines,
  Download,
  FileText,
  Headphones,
  Mic,
  Square,
  Upload,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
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

type StudioTab = "read" | "recall" | "studio" | "connections";
type BusyTask =
  | null
  | "demo"
  | "guide"
  | "translate"
  | "tts"
  | "stt"
  | "grade"
  | "doc"
  | "dictate"
  | "clone"
  | "search"
  | "cowork";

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

const STUDIO_TABS: readonly { id: StudioTab; label: string }[] = [
  { id: "read", label: "Read & Listen" },
  { id: "recall", label: "Voice & Active Recall" },
  { id: "studio", label: "Docs, Dictate & Voice Studio" },
  { id: "connections", label: "Cross-Book Connections" },
];

const CROSS_BOOK_PROMPTS: readonly string[] = [
  "How do Marcus Aurelius and Tagore both frame attention and inner freedom?",
  "Compare trust and judgment in the Panchatantra with Stoic control.",
  "Where do duty, restraint, and ordinary labor meet across all three chapters?",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isAsciiWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /[A-Za-z0-9]/.test(ch));
}

function highlightTerms(
  text: string,
  terms: { term: string; meaning: string }[],
): ReactNode {
  if (!terms.length || !text) return text;

  const meaningMap = new Map<string, string>();
  const uniqueTerms: string[] = [];

  for (const entry of terms) {
    const clean = entry.term.trim();
    if (clean.length < 3) continue;
    const key = clean.toLowerCase();
    if (!meaningMap.has(key)) {
      meaningMap.set(key, entry.meaning);
      uniqueTerms.push(clean);
    }
  }

  if (!uniqueTerms.length) return text;
  uniqueTerms.sort((a, b) => b.length - a.length);

  const pattern = new RegExp(`(${uniqueTerms.map(escapeRegExp).join("|")})`, "gi");
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    const matched = match[0];
    if (!matched) {
      pattern.lastIndex += 1;
      continue;
    }
    const start = match.index;
    const end = start + matched.length;
    const startsAscii = isAsciiWordChar(matched[0]);
    const endsAscii = isAsciiWordChar(matched[matched.length - 1]);
    const blockedLeft = startsAscii && isAsciiWordChar(text[start - 1]);
    const blockedRight = endsAscii && isAsciiWordChar(text[end]);

    if (blockedLeft || blockedRight) {
      continue;
    }

    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }
    nodes.push(
      <mark
        key={`hl-${keyCounter++}`}
        className="ll-highlight"
        title={meaningMap.get(matched.toLowerCase())}
      >
        {matched}
      </mark>,
    );
    lastIndex = end;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes.length > 0 ? nodes : text;
}

function GranthaArchMark() {
  return (
    <svg
      className="ll-brand-mark"
      viewBox="0 0 40 40"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
    >
      {/* Stepped monumental arch */}
      <path
        d="M12.5 11.5H27.5M14 14.2H26M11 26.5V16.2H29V26.5"
        stroke="#1C1A17"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M16.2 26.5V21.5C16.2 19.3 17.9 17.6 20 17.6C22.1 17.6 23.8 19.3 23.8 21.5V26.5"
        stroke="#1C1A17"
        strokeWidth="1.5"
      />
      {/* Living pulse crest */}
      <path
        d="M12 8.2H16.6L18.1 5.2L20 10.6L21.9 4.5L23.4 8.2H28"
        stroke="#B8863B"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Open folio pages forming the base */}
      <path
        d="M5 27.2C10.8 25.8 15.6 26.8 20 30.8C24.4 26.8 29.2 25.8 35 27.2V31.8C29.4 30.4 24.4 31.3 20 35C15.6 31.3 10.6 30.4 5 31.8V27.2Z"
        stroke="#C4532E"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20 30.8V35"
        stroke="#C4532E"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function ParchmentSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div className="ll-skeleton-group" aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <span
          key={index}
          className="ll-skeleton-line"
          style={{
            width:
              index === lines - 1
                ? "64%"
                : index % 2 === 1
                  ? "92%"
                  : "100%",
          }}
        />
      ))}
    </div>
  );
}

function busyMessage(task: BusyTask): string {
  switch (task) {
    case "demo":
      return "Running 1-Click Judge Demo: Sarvam 105B, Mayura, and Bulbul…";
    case "guide":
      return "Generating active-recall guide with Sarvam 105B…";
    case "translate":
      return "Translating chapter with Mayura…";
    case "tts":
      return "Synthesizing Bulbul audio narration…";
    case "stt":
      return "Transcribing spoken recall with Saaras v4…";
    case "grade":
      return "Calibrating mastery score with Sarvam Prism…";
    case "doc":
      return "Parsing document with Document AI…";
    case "dictate":
      return "Formatting spoken margin note with Dictate…";
    case "clone":
      return "Generating cloned voice narration with Content Studio…";
    case "search":
      return "Synthesizing cross-book connections with Token Factory…";
    case "cowork":
      return "Compiling retention plan with Cowork Managed Agents…";
    default:
      return "";
  }
}

export function GranthaStudio({ initialLanguage }: GranthaStudioProps) {
  const validInitialLanguage = resolveLanguage(initialLanguage);
  const [tab, setTab] = useState<StudioTab>("read");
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
  const [translatedLang, setTranslatedLang] = useState<LanguageCode | null>(
    null,
  );
  const [guide, setGuide] = useState<StudyGuide | null>(null);
  const [guideLang, setGuideLang] = useState<LanguageCode | null>(null);
  const [audio, setAudio] = useState("");
  const [audioLang, setAudioLang] = useState<LanguageCode | null>(null);
  const [clonedAudio, setClonedAudio] = useState("");
  const [clonedAudioLang, setClonedAudioLang] = useState<LanguageCode | null>(
    null,
  );
  const [clonedVoiceInfo, setClonedVoiceInfo] = useState("");
  const [activeAudioTrack, setActiveAudioTrack] = useState<"bulbul" | "clone">(
    "bulbul",
  );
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
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [busyTask, setBusyTask] = useState<BusyTask>(null);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);

  const busy = busyTask !== null;
  const recorderRef = useRef<MediaRecorder | null>(null);
  const dictateRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const dictateChunksRef = useRef<Blob[]>([]);
  const inspectorTriggerRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<Record<StudioTab, HTMLButtonElement | null>>({
    read: null,
    recall: null,
    studio: null,
    connections: null,
  });

  const selectedSample =
    sampleChapters.find((chapter) => chapter.id === sampleId) ??
    sampleChapters[0];
  const sourceText = customText.trim() || selectedSample.text;
  const activeLanguageOption =
    languageOptions.find((option) => option.code === language) ??
    languageOptions[languageOptions.length - 1];
  const translatedLangOption = translatedLang
    ? languageOptions.find((option) => option.code === translatedLang) ?? null
    : null;
  const guideLangOption = guideLang
    ? languageOptions.find((option) => option.code === guideLang) ?? null
    : null;
  const translationStale = Boolean(
    translatedText && translatedLang && translatedLang !== language,
  );
  const guideStale = Boolean(guide && guideLang && guideLang !== language);

  const highlightedSource = useMemo(
    () => highlightTerms(sourceText, guide?.key_terms ?? []),
    [sourceText, guide?.key_terms],
  );
  const highlightedTranslation = useMemo(
    () => highlightTerms(translatedText, guide?.key_terms ?? []),
    [translatedText, guide?.key_terms],
  );

  const activeDockAudio =
    activeAudioTrack === "clone" ? clonedAudio : audio;
  const activeDockLang =
    activeAudioTrack === "clone" ? clonedAudioLang : audioLang;
  const showAudioDock =
    tab === "read" || Boolean(audio) || Boolean(clonedAudio);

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
      setTranslatedLang("en-IN");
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
    setTranslatedLang(language);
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
    setGuideLang(language);
  }

  async function narrate(text: string) {
    const result = await apiPost<{
      audio_base64: string;
      content_type: string;
    }>("/api/tts", { text, language });
    setAudio(`data:${result.content_type};base64,${result.audio_base64}`);
    setAudioLang(language);
    setActiveAudioTrack("bulbul");
  }

  function selectChapter(id: string) {
    setSampleId(id);
    setCustomText("");
    setDocTitle("");
    setTranslatedText("");
    setTranslatedLang(null);
    setGuide(null);
    setGuideLang(null);
    setAudio("");
    setAudioLang(null);
    setClonedAudio("");
    setClonedAudioLang(null);
    setClonedVoiceInfo("");
    setActiveAudioTrack("bulbul");
    setError("");
  }

  async function runDemo() {
    setTab("read");
    setBusyTask("demo");
    setError("");
    setCustomText("");
    setDocTitle("");
    setSampleId(sampleChapters[0].id);
    setTranslatedText("");
    setTranslatedLang(null);
    setGuide(null);
    setGuideLang(null);
    setAudio("");
    setAudioLang(null);
    setClonedAudio("");
    setClonedAudioLang(null);
    setClonedVoiceInfo("");
    setActiveAudioTrack("bulbul");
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
      setBusyTask(null);
    }
  }

  async function runAction(task: Exclude<BusyTask, null>, action: () => Promise<void>) {
    setBusyTask(task);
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
      setBusyTask(null);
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

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let targetIndex = -1;
    if (event.key === "ArrowRight") {
      targetIndex = (index + 1) % STUDIO_TABS.length;
    } else if (event.key === "ArrowLeft") {
      targetIndex = (index - 1 + STUDIO_TABS.length) % STUDIO_TABS.length;
    } else if (event.key === "Home") {
      targetIndex = 0;
    } else if (event.key === "End") {
      targetIndex = STUDIO_TABS.length - 1;
    }
    if (targetIndex === -1) return;

    event.preventDefault();
    const nextTab = STUDIO_TABS[targetIndex].id;
    setTab(nextTab);
    const nextButton = tabRefs.current[nextTab];
    nextButton?.focus();
    nextButton?.scrollIntoView({ block: "nearest", inline: "nearest" });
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
          setBusyTask("stt");
          setError("");
          const result = await apiPost<{ transcript: string }>(
            "/api/stt",
            form,
          );
          setAnswer(result.transcript);
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Recording could not be transcribed.",
          );
        } finally {
          setBusyTask(null);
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
      throw new Error(
        "Choose a PDF or image file first, or load the sample PDF.",
      );
    }
    const result = await apiPost<{
      markdown: string;
      title: string;
      pages: number;
    }>("/api/doc-ai/parse", form);
    setCustomText(result.markdown);
    setDocTitle(
      `${result.title} (${result.pages} page${result.pages === 1 ? "" : "s"})`,
    );
    setTranslatedText("");
    setTranslatedLang(null);
    setGuide(null);
    setGuideLang(null);
    setAudio("");
    setAudioLang(null);
    setClonedAudio("");
    setClonedAudioLang(null);
    setClonedVoiceInfo("");
    setActiveAudioTrack("bulbul");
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
        form.append("vocabulary", JSON.stringify(guide?.key_terms ?? []));
        try {
          setBusyTask("dictate");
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
          setBusyTask(null);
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
      throw new Error(
        "Upload a reference voice clip or use the sample narrator.",
      );
    }
    const result = await apiPost<{
      audio_base64: string;
      content_type: string;
      voice_id: string;
      cached_voice: boolean;
    }>("/api/studio/voice-clone", form);
    setClonedAudio(`data:${result.content_type};base64,${result.audio_base64}`);
    setClonedAudioLang(language);
    setActiveAudioTrack("clone");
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
    const blob = new Blob([coworkPlan], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `granthapulse-retention-plan-${language}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function triggerBulbulFromDock() {
    if (audio && audioLang === language) {
      setActiveAudioTrack("bulbul");
      return;
    }
    const textToRead =
      guide && guide.digest.length > 0
        ? [...guide.digest, ...guide.questions].join(" ")
        : `${docTitle || selectedSample.title}. ${sourceText.slice(0, 500)}`;
    void runAction("tts", () => narrate(textToRead));
  }

  const handleCloseInspector = useCallback(() => {
    setInspectorOpen(false);
  }, []);

  function triggerCloneFromDock() {
    if (clonedAudio && clonedAudioLang === language) {
      setActiveAudioTrack("clone");
      return;
    }
    void runAction("clone", () => cloneAndNarrate(true));
  }

  return (
    <div
      className={`gp-studio ${showAudioDock ? (activeDockAudio ? "has-dock-audio" : "has-dock-compact") : ""}`}
      data-lang={language}
    >
      <header className="topbar">
        <div className="ll-masthead-inner content-width">
          <div className="ll-masthead-brand-group">
            <div className="brand">
              <GranthaArchMark />
              <div className="ll-wordmark">
                <span className="ll-wordmark-title">GranthaPulse</span>
                <span className="ll-wordmark-sub">The Living Library</span>
              </div>
            </div>
            <Link href="/" className="ll-back-link">
              <ArrowLeft size={14} strokeWidth={1.7} aria-hidden="true" />
              <span>India Gate</span>
            </Link>
          </div>

          <div className="ll-masthead-actions">
            <button
              ref={inspectorTriggerRef}
              type="button"
              className="ll-inspector-trigger"
              onClick={() => setInspectorOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={inspectorOpen}
            >
              [ Inspector · {events.length} ]
            </button>
            <button
              className="button primary"
              type="button"
              onClick={runDemo}
              disabled={busy}
            >
              {busy ? "Working…" : "1-Click Judge Demo"}
            </button>
          </div>
        </div>
      </header>

      <div className="ll-language-bar">
        <div className="ll-language-bar-inner content-width">
          <div
            className="ll-script-strip"
            role="group"
            aria-label="Choose reading language"
          >
            {languageOptions.map(({ code, name }) => {
              const isActive = language === code;
              return (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  data-script={code}
                  className={`ll-script-btn ${isActive ? "is-active" : ""}`}
                  aria-pressed={isActive}
                  onClick={() => changeLanguage(code)}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <div className="language-control">
            <label htmlFor="language" className="sr-only">
              Reading language
            </label>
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
        </div>
      </div>

      <main className="ll-main">
        <div className="ll-live-region sr-only" aria-live="polite">
          {busyMessage(busyTask)}
        </div>

        <section className="ll-editorial-intro content-width">
          <div>
            <p className="eyebrow">Active Recall Reading Sanctuary</p>
            <h1>
              Read deeply. <em>Remember what matters.</em>
            </h1>
          </div>
          <p className="ll-intro-note">
            Side-by-side literary translation, Socratic active recall, live oral
            examination, and spaced retention powered by eleven live Sarvam AI
            products.
          </p>
        </section>

        {error && (
          <p className="error-banner content-width" role="alert">
            {error}
          </p>
        )}

        <nav className="tabs content-width" aria-label="Reading workspace">
          <div
            className="ll-tablist"
            role="tablist"
            aria-label="Reading studio sections"
          >
            {STUDIO_TABS.map(({ id, label }, index) => {
              const isSelected = tab === id;
              return (
                <button
                  ref={(el) => {
                    tabRefs.current[id] = el;
                  }}
                  type="button"
                  key={id}
                  id={`tab-${id}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${id}`}
                  tabIndex={isSelected ? 0 : -1}
                  className={isSelected ? "active" : ""}
                  onClick={() => setTab(id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </nav>

        {tab === "read" && (
          <div
            id="panel-read"
            role="tabpanel"
            aria-labelledby="tab-read"
            className="content-width"
          >
            <section className="ll-chapter-shelf" aria-label="Chapter shelf">
              {sampleChapters.map((chapter, idx) => {
                const isSelected = !docTitle && !customText.trim() && sampleId === chapter.id;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    className={`ll-bookplate ${isSelected ? "is-selected" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => selectChapter(chapter.id)}
                  >
                    <span className="ll-bookplate-index">
                      0{idx + 1} · {chapter.author}
                    </span>
                    <span className="ll-bookplate-title">{chapter.title}</span>
                    <span className="ll-bookplate-theme">{chapter.theme}</span>
                  </button>
                );
              })}

              <button
                type="button"
                className={`ll-bookplate ll-bookplate-doc ${docTitle ? "is-selected" : ""}`}
                disabled={busy}
                onClick={() => runAction("doc", () => parseDocument(true))}
              >
                <span className="ll-bookplate-index">
                  <FileText size={12} strokeWidth={1.7} aria-hidden="true" />
                  <span>Document AI · sarvam-vision-v1</span>
                </span>
                <span className="ll-bookplate-title">
                  Load Sample PDF (Document AI)
                </span>
                <span className="ll-bookplate-theme">
                  Parse bundled 1-page PDF straight into the folio
                </span>
              </button>
            </section>

            <section className="workspace">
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

                {(docTitle || customText.trim()) && (
                  <div className="ll-import-note">
                    <span>
                      {docTitle
                        ? `Loaded from Document AI: ${docTitle}`
                        : "Showing custom pasted passage"}
                    </span>
                    <button
                      type="button"
                      className="ll-inline-reset"
                      onClick={() => {
                        setCustomText("");
                        setDocTitle("");
                        setTranslatedText("");
                        setTranslatedLang(null);
                        setGuide(null);
                        setGuideLang(null);
                      }}
                    >
                      Restore chapter
                    </button>
                  </div>
                )}

                <div className="ll-control-bar">
                  <div
                    className="ll-segmented"
                    role="group"
                    aria-label="Translation tone"
                  >
                    {(
                      [
                        ["formal", "Formal"],
                        ["modern-colloquial", "Modern colloquial"],
                        ["code-mixed", "Code-mixed"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={`ll-seg-btn ${mode === value ? "is-active" : ""}`}
                        aria-pressed={mode === value}
                        onClick={() => setMode(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="ll-control-right">
                    <select
                      className="ll-script-select"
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
                        runAction("translate", () => translateText(sourceText))
                      }
                    >
                      Translate
                    </button>
                  </div>
                </div>

                <div className="text-columns">
                  <div className="ll-folio-pane" lang="en">
                    <h3>Original · English</h3>
                    <p className="ll-prose">{highlightedSource}</p>
                  </div>
                  <div
                    className="ll-folio-pane ll-folio-translation"
                    lang={translatedLang ?? language}
                    data-lang={translatedLang ?? language}
                  >
                    <h3>
                      {translationStale && translatedLangOption
                        ? `${translatedLangOption.name} · ${translatedLang}`
                        : `${activeLanguageOption.name} · ${language}`}
                    </h3>
                    {translationStale && translatedLangOption && (
                      <p className="ll-stale-note" role="status">
                        Showing {translatedLangOption.name} ({translatedLang}) — click
                        Translate for {activeLanguageOption.name}.
                      </p>
                    )}
                    {(busyTask === "translate" || busyTask === "demo") &&
                    !translatedText ? (
                      <ParchmentSkeleton lines={6} />
                    ) : translatedText ? (
                      <p className="ll-prose ll-indic-copy">
                        {highlightedTranslation}
                      </p>
                    ) : (
                      <p className="placeholder">
                        Choose Translate or run 1-Click Judge Demo to view this
                        passage in {activeLanguageOption.name}.
                      </p>
                    )}
                  </div>
                </div>

                <details className="ll-paste-disclosure">
                  <summary>Paste a custom chapter or excerpt</summary>
                  <div className="ll-paste-body">
                    <label className="custom-label" htmlFor="custom-chapter">
                      Custom chapter text
                    </label>
                    <textarea
                      id="custom-chapter"
                      value={customText}
                      onChange={(event) => {
                        setCustomText(event.target.value);
                        if (!event.target.value.trim()) setDocTitle("");
                      }}
                      placeholder="Paste chapter text here to read, translate, and build a recall guide"
                      rows={4}
                    />
                  </div>
                </details>
              </article>

              <aside className="guide-column">
                <p className="eyebrow">Sarvam 105B</p>
                <h2>Active-recall guide</h2>
                <div className="guide-actions">
                  <button
                    className="button secondary"
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction("guide", () => generateGuide(sourceText))
                    }
                  >
                    Generate guide
                  </button>
                  <button
                    className="button secondary"
                    type="button"
                    disabled={busy || !guide}
                    onClick={() =>
                      runAction("tts", () =>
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
                {(busyTask === "guide" || busyTask === "demo") && !guide ? (
                  <ParchmentSkeleton lines={7} />
                ) : guide ? (
                  <div
                    className="guide-content ll-indic-copy"
                    lang={guideLang ?? language}
                    data-lang={guideLang ?? language}
                  >
                    {guideStale && guideLangOption && (
                      <p className="ll-stale-note" role="status">
                        Generated in {guideLangOption.name} ({guideLang}) —
                        click Generate guide for {activeLanguageOption.name}.
                      </p>
                    )}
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
                    <div className="ll-glossary">
                      {guide.key_terms.map((item, index) => (
                        <p key={index}>
                          <mark className="ll-highlight">{item.term}</mark>
                          <span className="ll-glossary-sep"> — </span>
                          {item.meaning}
                        </p>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="placeholder">
                    Generate a guide to distill three takeaways, Socratic
                    questions, and inline pale-butter highlights across the
                    passage.
                  </p>
                )}
              </aside>
            </section>
          </div>
        )}

        {tab === "recall" && (
          <section
            id="panel-recall"
            role="tabpanel"
            aria-labelledby="tab-recall"
            className="recall-grid content-width"
          >
            <article className="recall-card">
              <p className="eyebrow">Saaras v4 · Speech Recall</p>
              <h2>Answer in your own words</h2>
              <div className="record-controls">
                <button
                  className={`record-button ${recording ? "recording" : ""}`}
                  type="button"
                  onClick={recording ? stopRecording : startRecording}
                  disabled={busy && !recording}
                >
                  {recording ? (
                    <Square size={14} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Mic size={15} strokeWidth={1.8} aria-hidden="true" />
                  )}
                  <span>{recording ? "Stop recording" : "Record Answer"}</span>
                </button>
                <span className={`ll-mic-status ${recording ? "is-live" : ""}`}>
                  <span className="ll-mic-dot" aria-hidden="true" />
                  {recording ? "Listening…" : "Microphone ready"}
                </span>
              </div>
              <label htmlFor="recall-answer">Typed or transcribed recall</label>
              <textarea
                id="recall-answer"
                className="ll-indic-copy"
                lang={language}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                rows={7}
                placeholder="Explain what you remember without looking back."
              />
              <button
                className="button primary"
                type="button"
                disabled={busy || !answer.trim()}
                onClick={() =>
                  runAction("grade", async () => {
                    const result = await apiPost<Grade>("/api/prism/grade", {
                      source: sourceText,
                      answer,
                      language,
                    });
                    setGrade(result);
                  })
                }
              >
                Grade Mastery
              </button>
            </article>

            <aside className="grade-card">
              <p className="eyebrow">Sarvam Prism · Calibrated Ledger</p>
              <h2>Calibrated mastery</h2>
              {busyTask === "grade" && !grade ? (
                <ParchmentSkeleton lines={5} />
              ) : grade ? (
                <>
                  <div className="probability-bars">
                    {Object.entries(grade.calibrated).map(
                      ([level, probability]) => (
                        <div className="probability-row" key={level}>
                          <span className="ll-level-name">{level}</span>
                          <div className="probability-track">
                            <div
                              className="probability-fill"
                              style={{
                                width: `${Math.max(0, Math.min(100, probability * 100))}%`,
                              }}
                            />
                          </div>
                          <strong className="ll-tabular">
                            {Math.round(probability * 100)}%
                          </strong>
                        </div>
                      ),
                    )}
                  </div>
                  <div className="ll-grade-summary">
                    <p className="grade-result">
                      Selected level: <strong>{grade.selected_level}</strong>
                    </p>
                    <p className="review-result ll-review-badge">
                      Next review: <strong>{grade.next_review}</strong>
                    </p>
                  </div>
                </>
              ) : (
                <p className="placeholder">
                  A five-level probability distribution and spaced-review date
                  will appear here after grading.
                </p>
              )}
            </aside>

            <div className="ll-oral-examiner-wrap">
              <p className="ll-oral-label">Oral Examiner</p>
              <VoiceRecallCall
                chapterTitle={docTitle || selectedSample.title}
                chapterExcerpt={sourceText}
                language={language}
                onLogEvent={(event) =>
                  setEvents((current) => [event, ...current])
                }
              />
            </div>
          </section>
        )}

        {tab === "studio" && (
          <section
            id="panel-studio"
            role="tabpanel"
            aria-labelledby="tab-studio"
            className="studio-grid content-width"
          >
            <article className="studio-card">
              <p className="eyebrow">Document AI · sarvam-vision-v1</p>
              <h2>Parse book PDF or page image</h2>
              <p className="studio-desc">
                Extract structured Markdown from a scanned page or PDF and load
                it directly into the Reading Folio so 105B, Mayura, Bulbul,
                Saaras, and Prism operate on it immediately.
              </p>
              <label className="custom-label" htmlFor="doc-upload">
                Upload PDF, PNG, or JPEG
              </label>
              <input
                id="doc-upload"
                className="file-input"
                type="file"
                accept="application/pdf,image/png,image/jpeg,image/webp"
                onChange={(event) =>
                  setDocFile(event.target.files?.[0] ?? null)
                }
              />
              <div className="guide-actions">
                <button
                  className="button primary"
                  type="button"
                  disabled={busy || !docFile}
                  onClick={() => runAction("doc", () => parseDocument(false))}
                >
                  <Upload size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>Parse uploaded file</span>
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("doc", () => parseDocument(true))}
                >
                  1-Click Sample PDF
                </button>
              </div>
            </article>

            <article className="studio-card">
              <p className="eyebrow">Dictate · dictate-v1</p>
              <h2>Commonplace margin notes</h2>
              <p className="studio-desc">
                Speak rough notes aloud. Active chapter key terms are passed as
                vocabulary so Dictate returns clean Markdown annotations.
              </p>
              <div className="record-controls">
                <button
                  className={`record-button ${dictating ? "recording" : ""}`}
                  type="button"
                  onClick={dictating ? stopDictation : startDictation}
                  disabled={busy && !dictating}
                >
                  {dictating ? (
                    <Square size={14} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Mic size={15} strokeWidth={1.8} aria-hidden="true" />
                  )}
                  <span>
                    {dictating ? "Stop dictation" : "Dictate margin note"}
                  </span>
                </button>
                <span className={`ll-mic-status ${dictating ? "is-live" : ""}`}>
                  <span className="ll-mic-dot" aria-hidden="true" />
                  {dictating
                    ? "Listening…"
                    : `${guide?.key_terms.length ?? 0} terms loaded`}
                </span>
              </div>
              {guide && guide.key_terms.length > 0 && (
                <div className="ll-vocab-chips" aria-label="Loaded vocabulary">
                  {guide.key_terms.slice(0, 12).map((item, idx) => (
                    <span className="ll-vocab-chip" key={`${item.term}-${idx}`}>
                      {item.term}
                    </span>
                  ))}
                </div>
              )}
              {notes.length > 0 ? (
                <div className="notes-list">
                  {notes.map((note) => (
                    <div className="note-item" key={note.id}>
                      <span className="note-meta">
                        {note.language} · {note.timestamp}
                      </span>
                      <p className="ll-indic-copy" lang={note.language}>
                        {note.markdown}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="placeholder">
                  Pinned Markdown annotations will appear here.
                </p>
              )}
            </article>

            <article className="studio-card studio-card-wide">
              <p className="eyebrow">Content Studio · Instant Voice Cloning</p>
              <h2>Narrate summary in a cloned voice</h2>
              <p className="studio-desc">
                Upload a short single-speaker reference clip (5–15s WAV/MP3) or
                use the bundled sample narrator to narrate the active
                chapter&apos;s 3-point digest in <strong>{language}</strong>.
                The sample narrator&apos;s <code>voice_id</code> is cached in
                memory to avoid recreating voices.
              </p>
              <label className="custom-label" htmlFor="voice-upload">
                Optional custom reference clip (WAV/MP3)
              </label>
              <input
                id="voice-upload"
                className="file-input"
                type="file"
                accept="audio/wav,audio/mpeg,audio/mp3,audio/ogg,audio/flac"
                onChange={(event) =>
                  setVoiceFile(event.target.files?.[0] ?? null)
                }
              />
              <div className="guide-actions">
                <button
                  className="button primary"
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("clone", () => cloneAndNarrate(true))}
                >
                  1-Click Sample Voice Clone
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={busy || !voiceFile}
                  onClick={() =>
                    runAction("clone", () => cloneAndNarrate(false))
                  }
                >
                  Clone uploaded voice
                </button>
              </div>
              {clonedVoiceInfo && (
                <p className="voice-meta">{clonedVoiceInfo}</p>
              )}
              {clonedAudio && (
                <audio className="ll-studio-audio" controls src={clonedAudio}>
                  Audio playback is unavailable.
                </audio>
              )}
            </article>
          </section>
        )}

        {tab === "connections" && (
          <section
            id="panel-connections"
            role="tabpanel"
            aria-labelledby="tab-connections"
            className="connections content-width"
          >
            <div className="connection-heading">
              <p className="eyebrow">Token Factory · Research Index</p>
              <h2>Cross-book connections</h2>
              <p>
                Ask one conceptual question across Marcus Aurelius,
                Panchatantra, and Rabindranath Tagore.
              </p>
            </div>
            <div
              className="ll-prompt-chips"
              role="group"
              aria-label="Suggested research questions"
            >
              {CROSS_BOOK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="ll-prompt-chip"
                  onClick={() => setSearchQuestion(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="search-box">
              <textarea
                className="ll-indic-copy"
                lang={language}
                aria-label="Cross-book question"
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
                  runAction("search", async () => {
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
            {busyTask === "search" && !searchAnswer ? (
              <div className="search-answer">
                <h3>Grounded synthesis</h3>
                <ParchmentSkeleton lines={4} />
              </div>
            ) : searchAnswer ? (
              <article className="search-answer">
                <h3>Grounded synthesis</h3>
                <p className="ll-indic-copy" lang={language}>
                  {searchAnswer}
                </p>
              </article>
            ) : null}
          </section>
        )}

        <section className="cowork-section content-width">
          <article className="cowork-card">
            <div className="cowork-header">
              <div>
                <p className="eyebrow">Cowork / Managed Agents · Dossier</p>
                <h2>Reading Coach (Cowork)</h2>
              </div>
              <div className="cowork-actions">
                <button
                  className="button primary"
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("cowork", compileRetentionPlan)}
                >
                  {busyTask === "cowork"
                    ? "Compiling…"
                    : "Compile Retention Plan"}
                </button>
                {coworkPlan && (
                  <button
                    className="button secondary"
                    type="button"
                    onClick={downloadRetentionPlan}
                  >
                    <Download size={14} strokeWidth={1.8} aria-hidden="true" />
                    <span>Download .md</span>
                  </button>
                )}
              </div>
            </div>
            <p className="studio-desc">
              Runs a persistent Sarvam Managed Agent (
              <code>GranthaPulse Study Coach</code>) to compile a 3-section
              Reading Retention Plan &amp; spaced-review schedule in{" "}
              <strong>{language}</strong> using your active chapter, digest, key
              terms, Prism mastery score, and margin notes.
            </p>
            {coworkMeta && <p className="voice-meta">{coworkMeta}</p>}
            {busyTask === "cowork" && !coworkPlan ? (
              <div className="plan-markdown">
                <ParchmentSkeleton lines={6} />
              </div>
            ) : coworkPlan ? (
              <div className="ll-indic-copy" lang={language}>
                <MarkdownPlan markdown={coworkPlan} />
              </div>
            ) : (
              <p className="placeholder">
                Click &ldquo;Compile Retention Plan&rdquo; to generate a
                downloadable Markdown study schedule.
              </p>
            )}
          </article>
        </section>
      </main>

      {showAudioDock && (
        <div className="ll-dock-shell">
          <aside
            className={`ll-audio-dock ${activeDockAudio ? "has-audio" : ""}`}
            aria-label="Obsidian Audio Studio Dock"
          >
            <div className="ll-dock-meta">
              <span className="ll-dock-eyebrow">Audio Studio</span>
              <span className="ll-dock-track-name">
                {busyTask === "tts"
                  ? "Synthesizing Bulbul…"
                  : busyTask === "clone"
                    ? "Cloning voice…"
                    : activeAudioTrack === "clone"
                      ? `Content Studio${activeDockLang ? ` · ${activeDockLang}` : ""}`
                      : `Bulbul${activeDockLang ? ` · ${activeDockLang}` : ""}`}
              </span>
            </div>
            {activeDockAudio && (
              <audio
                className="audio-player ll-dock-player"
                controls
                src={activeDockAudio}
              >
                Audio playback is unavailable.
              </audio>
            )}
            <div className="ll-dock-controls">
              <button
                type="button"
                className={`ll-dock-btn ${activeAudioTrack === "bulbul" ? "is-active" : ""}`}
                disabled={busy}
                aria-pressed={activeAudioTrack === "bulbul"}
                onClick={triggerBulbulFromDock}
              >
                <Headphones
                  size={14}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <span>Bulbul</span>
              </button>
              <button
                type="button"
                className={`ll-dock-btn ${activeAudioTrack === "clone" ? "is-active" : ""}`}
                disabled={busy}
                aria-pressed={activeAudioTrack === "clone"}
                onClick={triggerCloneFromDock}
              >
                <AudioLines
                  size={14}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <span>Voice Clone</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <EngineInspector
        events={events}
        open={inspectorOpen}
        onClose={handleCloseInspector}
        triggerRef={inspectorTriggerRef}
      />
    </div>
  );
}
