"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SEEN_KEY = "granthapulse_intro_seen";
const SESSION_SKIP_KEY = "granthapulse_intro_skipped_session";
const FADE_MS = 600;
const START_STALL_MS = 7000;
const MAX_DURATION_MS = 18000;

type OverlayPhase = "hidden" | "playing" | "fading";

function safeGet(storage: "local" | "session", key: string): string | null {
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: "local" | "session", key: string, value: string): void {
  try {
    (storage === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function clearRootAttr(): void {
  document.documentElement.removeAttribute("data-gp-intro");
}

export function IntroOverlay() {
  const [phase, setPhase] = useState<OverlayPhase>("hidden");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dismissingRef = useRef(false);
  const startedRef = useRef(false);
  const stallTimerRef = useRef<number | null>(null);
  const maxTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const prevOverflowRef = useRef<string>("");

  const clearTimers = useCallback(() => {
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
  }, []);

  const restoreScroll = useCallback(() => {
    document.body.style.overflow = prevOverflowRef.current;
  }, []);

  const dismiss = useCallback(
    (persist: "seen" | "session") => {
      if (dismissingRef.current) return;
      dismissingRef.current = true;
      clearTimers();

      if (persist === "seen") {
        safeSet("local", SEEN_KEY, "1");
      } else {
        safeSet("session", SESSION_SKIP_KEY, "1");
      }

      clearRootAttr();
      restoreScroll();
      setPhase("fading");

      fadeTimerRef.current = window.setTimeout(() => {
        setPhase("hidden");
        fadeTimerRef.current = null;
      }, FADE_MS);
    },
    [clearTimers, restoreScroll],
  );

  useEffect(() => {
    const rootPending =
      document.documentElement.getAttribute("data-gp-intro") === "pending";
    const alreadySeen = safeGet("local", SEEN_KEY) === "1";
    const skippedSession = safeGet("session", SESSION_SKIP_KEY) === "1";
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!rootPending || alreadySeen || skippedSession || reducedMotion) {
      clearRootAttr();
      return;
    }

    prevOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dismissingRef.current = false;
    startedRef.current = false;

    const rafId = window.requestAnimationFrame(() => {
      setPhase("playing");
    });

    stallTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (video && (video.currentTime > 0 || video.ended)) {
        startedRef.current = true;
        return;
      }
      if (!startedRef.current) {
        dismiss("session");
      }
    }, START_STALL_MS);

    maxTimerRef.current = window.setTimeout(() => {
      dismiss("session");
    }, MAX_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearTimers();
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      clearRootAttr();
      restoreScroll();
    };
  }, [clearTimers, dismiss, restoreScroll]);

  useEffect(() => {
    if (phase !== "playing") return;
    const video = videoRef.current;
    if (!video) return;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Autoplay blocked or interrupted — wait briefly for stall timer or dismiss
      });
    }
  }, [phase]);

  if (phase === "hidden") return null;

  const isFading = phase === "fading";

  return (
    <div
      className={`gp-intro-overlay${isFading ? " is-fading" : ""}`}
      data-testid="gp-intro-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="GranthaPulse intro video"
    >
      <video
        ref={videoRef}
        src="/granthapulse-intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        className="gp-intro-video"
        onPlaying={() => {
          startedRef.current = true;
          if (stallTimerRef.current !== null) {
            window.clearTimeout(stallTimerRef.current);
            stallTimerRef.current = null;
          }
        }}
        onTimeUpdate={(event) => {
          if (!startedRef.current && event.currentTarget.currentTime > 0) {
            startedRef.current = true;
            if (stallTimerRef.current !== null) {
              window.clearTimeout(stallTimerRef.current);
              stallTimerRef.current = null;
            }
          }
        }}
        onEnded={() => dismiss("seen")}
        onError={() => dismiss("session")}
      />
      <button
        type="button"
        className="gp-intro-skip"
        aria-label="Skip intro video"
        onClick={() => dismiss("seen")}
      >
        Skip
      </button>
    </div>
  );
}
