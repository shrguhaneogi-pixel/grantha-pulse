"use client";

import Image from "next/image";
import { ASSETS, type ThemeMode } from "./config/assets";

interface CelestialTogglesProps {
  theme: ThemeMode;
  visible: boolean;
  onSelectTheme: (theme: ThemeMode) => void;
}

export function CelestialToggles({
  theme,
  visible,
  onSelectTheme,
}: CelestialTogglesProps) {
  const isLight = theme === "light";
  const isDark = theme === "dark";

  return (
    <div
      className={`fixed inset-x-0 top-[16%] sm:top-1/2 sm:-translate-y-1/2 z-20 flex items-center justify-between px-6 sm:px-8 md:px-14 lg:px-20 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? "opacity-100 scale-100" : "opacity-0 scale-[0.88]"
      }`}
      aria-hidden={!visible}
    >
      {/* Left Toggle — Sun (Light Mode) */}
      <button
        type="button"
        onClick={() => onSelectTheme("light")}
        aria-label="Light mode"
        aria-pressed={isLight}
        tabIndex={visible ? 0 : -1}
        className={`group relative flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "pointer-events-auto cursor-pointer" : "pointer-events-none"
        } w-[68px] h-[68px] sm:w-[88px] sm:h-[88px] md:w-[108px] md:h-[108px] lg:w-[122px] lg:h-[122px] ${
          isLight
            ? "opacity-100 scale-100 hover:scale-[1.06]"
            : "opacity-[0.42] scale-[0.94] hover:opacity-[0.68] hover:scale-[1.0] saturate-[0.65]"
        }`}
      >
        {/* Multi-layer warm golden-amber pulsing halo (active in Light Mode only) */}
        <span
          aria-hidden="true"
          className={`absolute -inset-12 sm:-inset-16 rounded-full transition-opacity duration-700 pointer-events-none ${
            isLight ? "opacity-100 gp-sun-glow-active" : "opacity-0"
          }`}
        />
        <span
          aria-hidden="true"
          className={`absolute -inset-5 sm:-inset-6 rounded-full transition-opacity duration-700 pointer-events-none ${
            isLight ? "opacity-85" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(circle, rgba(255,214,128,0.38) 0%, rgba(226,144,58,0.16) 44%, rgba(226,144,58,0) 70%)",
          }}
        />
        <span className="relative block w-full h-full rounded-full overflow-hidden gp-celestial-mask">
          <Image
            src={ASSETS.sunImage}
            alt="Sun"
            fill
            sizes="122px"
            unoptimized
            loading="eager"
            draggable={false}
            className={`object-cover scale-[1.16] select-none pointer-events-none transition-all duration-700 ${
              isLight ? "brightness-100" : "brightness-90 contrast-95"
            }`}
          />
        </span>
      </button>

      {/* Right Toggle — Moon (Dark Mode) */}
      <button
        type="button"
        onClick={() => onSelectTheme("dark")}
        aria-label="Dark mode"
        aria-pressed={isDark}
        tabIndex={visible ? 0 : -1}
        className={`group relative flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "pointer-events-auto cursor-pointer" : "pointer-events-none"
        } w-[68px] h-[68px] sm:w-[88px] sm:h-[88px] md:w-[108px] md:h-[108px] lg:w-[122px] lg:h-[122px] ${
          isDark
            ? "opacity-100 scale-100 hover:scale-[1.06]"
            : "opacity-[0.42] scale-[0.94] hover:opacity-[0.68] hover:scale-[1.0] saturate-[0.62]"
        }`}
      >
        {/* Cool silver-champagne celestial halo (active in Dark Mode only) */}
        <span
          aria-hidden="true"
          className={`absolute -inset-12 sm:-inset-16 rounded-full transition-opacity duration-700 pointer-events-none ${
            isDark ? "opacity-100 gp-moon-glow-active" : "opacity-0"
          }`}
        />
        <span
          aria-hidden="true"
          className={`absolute -inset-5 sm:-inset-6 rounded-full transition-opacity duration-700 pointer-events-none ${
            isDark ? "opacity-90" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(circle, rgba(240,234,222,0.28) 0%, rgba(182,196,218,0.12) 44%, rgba(182,196,218,0) 70%)",
          }}
        />
        <span className="relative block w-full h-full rounded-full overflow-hidden gp-celestial-mask">
          <Image
            src={ASSETS.moonImage}
            alt="Moon"
            fill
            sizes="122px"
            unoptimized
            loading="eager"
            draggable={false}
            className="object-cover scale-[1.16] select-none pointer-events-none"
          />
        </span>
      </button>
    </div>
  );
}
