"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ActiveRegion, ThemeMode } from "./config/assets";
import { computeCursorStretch, dampFactor } from "./utils/scrollMath";

interface LiquidGlassCursorProps {
  theme: ThemeMode;
  activeRegion: ActiveRegion | null;
  containerRef: React.RefObject<HTMLElement | null>;
}

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

function subscribeFinePointer(onChange: () => void): () => void {
  const mq = window.matchMedia(FINE_POINTER_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getFinePointerSnapshot(): boolean {
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getFinePointerServerSnapshot(): boolean {
  return false;
}

/**
 * 60fps pure-CSS optical liquid glass cursor for the India Map overlay.
 * - Idle: 18px translucent glass droplet with crisp specular rim highlight.
 * - Hovering an active state: fluidly morphs into a refractive glass pill
 *   displaying ONLY the region's native script with generous vertical padding.
 */
export function LiquidGlassCursor({
  theme,
  activeRegion,
  containerRef,
}: LiquidGlassCursorProps) {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<ActiveRegion | null>(activeRegion);
  const hasFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot,
  );
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    activeRef.current = activeRegion;
  }, [activeRegion]);

  useEffect(() => {
    if (!hasFinePointer) return;
    const container = containerRef.current;
    if (!container) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const prev = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    let rafId = 0;
    let lastTime = performance.now();
    let pointerInside = false;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!pointerInside) {
        current.x = e.clientX;
        current.y = e.clientY;
        prev.x = e.clientX;
        prev.y = e.clientY;
        pointerInside = true;
        setVisible(true);
      }
    };

    const onPointerLeave = () => {
      pointerInside = false;
      setVisible(false);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const factor = dampFactor(16.5, dt);
      prev.x = current.x;
      prev.y = current.y;
      current.x += (target.x - current.x) * factor;
      current.y += (target.y - current.y) * factor;

      const vx = ((current.x - prev.x) / Math.max(0.008, dt)) * 0.016;
      const vy = ((current.y - prev.y) / Math.max(0.008, dt)) * 0.016;

      const el = cursorRef.current;
      if (el) {
        const expanded = Boolean(activeRef.current);
        const { scaleX, scaleY, angleDeg } = computeCursorStretch(vx, vy, expanded);
        if (expanded) {
          // Keep script upright & gently elastic when expanded as a glass pill
          el.style.transform = `translate3d(${current.x.toFixed(1)}px, ${current.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
        } else {
          el.style.transform = `translate3d(${current.x.toFixed(1)}px, ${current.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${angleDeg.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      cancelAnimationFrame(rafId);
    };
  }, [containerRef, hasFinePointer]);

  if (!hasFinePointer) return null;

  const isExpanded = Boolean(activeRegion);
  const surfaceClass = theme === "dark" ? "gp-glass-dark" : "gp-glass-light";

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`gp-glass-cursor transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className={`gp-glass-surface ${surfaceClass} ${
          isExpanded
            ? "px-6 py-2.5 min-w-[92px] min-h-[48px]"
            : "w-[18px] h-[18px] min-w-[18px] min-h-[18px]"
        }`}
      >
        <span
          className={`relative z-10 whitespace-nowrap select-none transition-opacity duration-200 ${
            isExpanded ? "opacity-100" : "opacity-0"
          }`}
          style={{
            fontFamily: activeRegion?.fontFamily,
            fontSize: "1.22rem",
            lineHeight: 1.55,
            fontWeight: 500,
            letterSpacing: "0.01em",
          }}
        >
          {activeRegion?.script ?? ""}
        </span>
      </div>
    </div>
  );
}
