"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ThemeMode } from "./config/assets";
import { areCelestialTogglesVisible } from "./utils/scrollMath";
import { CelestialToggles } from "./CelestialToggles";
import { IndiaMapOverlay } from "./IndiaMapOverlay";
import "./landing.css";

const SanctuaryCanvas = dynamic(
  () => import("./SanctuaryCanvas").then((mod) => mod.SanctuaryCanvas),
  { ssr: false },
);

export interface IndiaGateLandingProps {
  onSelectLanguage?: (code: string) => void;
}

export function IndiaGateLanding({ onSelectLanguage }: IndiaGateLandingProps) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [bloomActive, setBloomActive] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const bloomTimerRef = useRef<number>(0);

  // Scope landing-page document chrome cleanly and restore on unmount
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("gp-landing-active");
    return () => {
      root.classList.remove("gp-landing-active");
      root.classList.remove("dark");
      document.body.style.overflow = "";
      if (bloomTimerRef.current) window.clearTimeout(bloomTimerRef.current);
    };
  }, []);

  // Sync root <html> dark class for scroll background continuity
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Lock body scroll while full-screen India map overlay is open
  useEffect(() => {
    if (mapOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mapOpen]);

  const handleBookOpenStart = useCallback(() => {
    setBloomActive(true);
  }, []);

  const handleBookOpenComplete = useCallback(() => {
    setMapOpen(true);
    if (bloomTimerRef.current) window.clearTimeout(bloomTimerRef.current);
    bloomTimerRef.current = window.setTimeout(() => setBloomActive(false), 360);
  }, []);

  const handleCloseMap = useCallback(() => {
    setMapOpen(false);
    setBloomActive(false);
  }, []);

  const togglesVisible = !mapOpen && areCelestialTogglesVisible(scrollProgress);

  return (
    <main className="gp-landing-root relative w-full overflow-x-clip">
      {/* 800ms eased banding-free theme background layers */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none gp-backdrop-light"
      />
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-0 pointer-events-none gp-backdrop-dark gp-theme-fade ${
          theme === "dark" ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Persistent full-bleed Three.js viewport (client-only dynamic import) */}
      <SanctuaryCanvas
        theme={theme}
        mapOpen={mapOpen}
        onScrollProgress={setScrollProgress}
        onBookOpenStart={handleBookOpenStart}
        onBookOpenComplete={handleBookOpenComplete}
      />

      {/* Left Sun & Right Moon toggles (visible only at scrollProgress < 0.03) */}
      <CelestialToggles
        theme={theme}
        visible={togglesVisible}
        onSelectTheme={setTheme}
      />

      {/* Warm light bloom transition between clicking the book and revealing the atlas */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 pointer-events-none transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          bloomActive ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle at 50% 50%, rgba(255,214,142,0.92) 0%, rgba(166,86,42,0.68) 46%, rgba(13,10,8,0.96) 100%)"
              : "radial-gradient(circle at 50% 50%, rgba(255,248,226,0.98) 0%, rgba(244,216,174,0.88) 52%, rgba(244,222,195,0.96) 100%)",
        }}
      />

      {/* Scene 3: Full-screen accurate d3-geo vector India map & liquid glass cursor */}
      <IndiaMapOverlay
        open={mapOpen}
        theme={theme}
        onClose={handleCloseMap}
        onSelectLanguage={onSelectLanguage}
      />

      {/* Single 400vh scroll journey container — strictly zero visible text or chrome */}
      <div
        aria-hidden="true"
        className="relative w-full pointer-events-none"
        style={{ height: "400vh" }}
      />
    </main>
  );
}

export default IndiaGateLanding;
