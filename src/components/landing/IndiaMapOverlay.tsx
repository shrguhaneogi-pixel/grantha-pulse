"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";
import { X } from "lucide-react";
import indiaTopoData from "./data/india-states.topo.json";
import {
  ACTIVE_REGION_MAP,
  dispatchSelectLanguage,
  type ActiveRegion,
  type ThemeMode,
} from "./config/assets";
import { LiquidGlassCursor } from "./LiquidGlassCursor";

interface StateProperties {
  st_nm: string;
  st_code: string;
}

interface IndiaMapOverlayProps {
  open: boolean;
  theme: ThemeMode;
  onClose: () => void;
  onSelectLanguage?: (code: string) => void;
}

const VIEW_W = 1000;
const VIEW_H = 1080;

export function IndiaMapOverlay({
  open,
  theme,
  onClose,
  onSelectLanguage,
}: IndiaMapOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [touchPillRegion, setTouchPillRegion] = useState<ActiveRegion | null>(null);
  const touchTimerRef = useRef<number>(0);

  const effectiveHoveredState = open ? hoveredState : null;
  const effectiveTouchPillRegion = open ? touchPillRegion : null;

  // Decode & project real geographically accurate India states from bundled TopoJSON
  const projectedStates = useMemo(() => {
    const topology = indiaTopoData as unknown as Topology<{
      states: GeometryCollection<StateProperties>;
    }>;
    const fc = feature(topology, topology.objects.states) as FeatureCollection<
      Geometry,
      StateProperties
    >;

    const projection = geoMercator().fitExtent(
      [
        [56, 36],
        [VIEW_W - 56, VIEW_H - 36],
      ],
      fc,
    );
    const pathGen = geoPath().projection(projection);

    return fc.features.map((feat) => {
      const name = feat.properties.st_nm;
      const d = pathGen(feat) ?? "";
      const centroid = pathGen.centroid(feat);
      const region = ACTIVE_REGION_MAP.get(name) ?? null;
      return {
        name,
        code: feat.properties.st_code,
        d,
        centroid: [
          Number.isFinite(centroid[0]) ? centroid[0] : VIEW_W / 2,
          Number.isFinite(centroid[1]) ? centroid[1] : VIEW_H / 2,
        ] as [number, number],
        region,
      };
    });
  }, []);

  const activeRegion = effectiveHoveredState
    ? (ACTIVE_REGION_MAP.get(effectiveHoveredState) ?? null)
    : null;

  const handleClose = useCallback(() => {
    setHoveredState(null);
    setTouchPillRegion(null);
    onClose();
  }, [onClose]);

  // Escape key closes overlay cleanly back to the pedestal.
  // Keep listener attached and inspect committed aria-hidden to avoid any
  // commit-to-effect race if Escape is pressed the instant the map opens.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        overlayRef.current?.getAttribute("aria-hidden") === "false"
      ) {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  useEffect(() => {
    return () => {
      if (touchTimerRef.current) window.clearTimeout(touchTimerRef.current);
    };
  }, []);

  const handleStateClick = useCallback(
    (region: ActiveRegion) => {
      dispatchSelectLanguage(region, onSelectLanguage);

      // Show a brief glass pill confirmation on touch devices
      if (window.matchMedia("(hover: none), (pointer: coarse)").matches) {
        setHoveredState(region.state);
        setTouchPillRegion(region);
        if (touchTimerRef.current) window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = window.setTimeout(() => {
          setTouchPillRegion(null);
          setHoveredState(null);
        }, 1250);
      }
    },
    [onSelectLanguage],
  );

  const isDark = theme === "dark";

  // Seamless Light/Dark cartographic palette
  const inactiveFill = isDark ? "#1a1512" : "#ece4d5";
  const inactiveStroke = isDark ? "rgba(186, 142, 96, 0.24)" : "rgba(148, 126, 98, 0.32)";
  const activeFill = isDark ? "#251a14" : "#f5ead9";
  const activeHoverFill = isDark ? "rgba(201, 90, 52, 0.28)" : "rgba(201, 90, 52, 0.16)";
  const activeStroke = isDark ? "#e0a458" : "#c95a34";
  const activeHoverStroke = isDark ? "#f6ca82" : "#b84320";
  const labelColor = isDark ? "rgba(235, 218, 194, 0.78)" : "rgba(66, 44, 30, 0.76)";

  // Keep interactive state paths in a stable DOM order so reordering on hover/focus
  // never moves a <path> between pointerdown and pointerup (which drops click events).
  const inactiveStates = projectedStates.filter((s) => !s.region);
  const activeStates = projectedStates.filter((s) => s.region);
  const hoveredStateData = effectiveHoveredState
    ? (activeStates.find((s) => s.name === effectiveHoveredState) ?? null)
    : null;

  return (
    <div
      ref={overlayRef}
      role={open ? "dialog" : undefined}
      aria-modal={open ? true : undefined}
      aria-hidden={!open}
      aria-label="India language atlas"
      data-testid="india-map-overlay"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden ${
        open
          ? "pointer-events-auto gp-hide-cursor opacity-100"
          : "pointer-events-none opacity-0"
      } ${isDark ? "gp-map-bg-dark" : "gp-map-bg-light"}`}
      style={{
        visibility: open ? "visible" : "hidden",
        transition: open
          ? "opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms linear 0ms"
          : "opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms linear 500ms",
      }}
    >
      {/* Minimal translucent close button in top-right corner */}
      <button
        type="button"
        onClick={handleClose}
        aria-label="Close map"
        tabIndex={open ? 0 : -1}
        className={`fixed top-5 right-5 sm:top-7 sm:right-7 z-70 flex items-center justify-center w-11 h-11 rounded-full border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 ${
          isDark
            ? "border-amber-200/25 bg-[#1a130f]/65 text-amber-100/85 hover:bg-[#2a1d16]/85 hover:border-amber-200/50 focus-visible:ring-amber-200/60"
            : "border-stone-500/25 bg-[#fdfbf5]/70 text-stone-800/80 hover:bg-[#fdfbf5]/95 hover:border-amber-700/45 focus-visible:ring-amber-700/50"
        }`}
        style={{
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        }}
      >
        <X className="w-5 h-5" strokeWidth={1.6} />
      </button>

      {/* Geographically accurate d3-geo SVG vector map of India */}
      <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-8 md:p-10">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={`w-full h-full max-w-[920px] max-h-[92vh] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            open ? "scale-100" : "scale-[0.95]"
          }`}
          role="img"
          aria-label="Interactive vector map of India"
        >
          <defs>
            {/* Subtle glowing vermilion-gold border halo for active states */}
            <filter id="gp-active-glow" x="-18%" y="-18%" width="136%" height="136%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation={isDark ? "3.5" : "2.2"}
                floodColor={isDark ? "#e0a458" : "#c95a34"}
                floodOpacity={isDark ? "0.45" : "0.28"}
              />
            </filter>
            <filter id="gp-hover-glow" x="-24%" y="-24%" width="148%" height="148%">
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation={isDark ? "7" : "5"}
                floodColor={isDark ? "#f0b868" : "#c95a34"}
                floodOpacity={isDark ? "0.72" : "0.46"}
              />
            </filter>
          </defs>

          {/* Inactive states (muted stone / muted charcoal with fine hairline borders) */}
          <g aria-hidden="true">
            {inactiveStates.map((st) => (
              <path
                key={st.code + st.name}
                d={st.d}
                fill={inactiveFill}
                stroke={inactiveStroke}
                strokeWidth={0.9}
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* 10 Highlighted Active States (stable DOM order for reliable click/tap handling) */}
          <g>
            {activeStates.map((st) => {
              const region = st.region!;
              const isHovered = effectiveHoveredState === st.name;
              return (
                <path
                  key={st.code + st.name}
                  d={st.d}
                  data-state={st.name}
                  data-lang-code={region.code}
                  role="button"
                  tabIndex={open ? 0 : -1}
                  aria-label={`${region.state} ${region.script}`}
                  fill={isHovered ? activeHoverFill : activeFill}
                  stroke={isHovered ? activeHoverStroke : activeStroke}
                  strokeWidth={isHovered ? 2.4 : 1.5}
                  strokeLinejoin="round"
                  filter="url(#gp-active-glow)"
                  className="outline-none transition-colors duration-200 focus-visible:stroke-[3]"
                  onPointerEnter={() => setHoveredState(st.name)}
                  onPointerLeave={() =>
                    setHoveredState((curr) => (curr === st.name ? null : curr))
                  }
                  onFocus={() => setHoveredState(st.name)}
                  onBlur={() =>
                    setHoveredState((curr) => (curr === st.name ? null : curr))
                  }
                  onClick={() => handleStateClick(region)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleStateClick(region);
                    }
                  }}
                />
              );
            })}
          </g>

          {/* Non-interactive hovered state elevation layer so glow always renders above neighbors */}
          {hoveredStateData && (
            <g pointerEvents="none" aria-hidden="true">
              <path
                d={hoveredStateData.d}
                fill={activeHoverFill}
                stroke={activeHoverStroke}
                strokeWidth={2.4}
                strokeLinejoin="round"
                filter="url(#gp-hover-glow)"
                style={{
                  transform: "translateY(-3px)",
                  transformOrigin: `${hoveredStateData.centroid[0]}px ${hoveredStateData.centroid[1]}px`,
                }}
              />
            </g>
          )}

          {/* Quiet minimal English state labels (smoothly fade out when that state is hovered) */}
          <g pointerEvents="none" aria-hidden="true">
            {activeStates.map((st) => {
              const region = st.region!;
              const isHovered = effectiveHoveredState === st.name;
              const [ox, oy] = region.labelOffset ?? [0, 0];
              const lx = st.centroid[0] + ox;
              const ly = st.centroid[1] + oy;
              return (
                <text
                  key={`label-${st.name}`}
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={labelColor}
                  fontFamily="var(--font-cormorant-garamond), 'Cormorant Garamond', Georgia, serif"
                  fontSize="12.2"
                  fontWeight={isDark ? "500" : "600"}
                  letterSpacing="0.055em"
                  className="select-none transition-opacity duration-250 ease-out"
                  style={{
                    opacity: isHovered ? 0 : 1,
                  }}
                >
                  {region.state}
                </text>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Touch-only transient native script glass pill feedback on tap */}
      {effectiveTouchPillRegion && (
        <div
          aria-live="polite"
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-80 pointer-events-none"
        >
          <div
            className={`gp-glass-surface px-7 py-3 ${
              isDark ? "gp-glass-dark" : "gp-glass-light"
            }`}
          >
            <span
              className="relative z-10 whitespace-nowrap"
              style={{
                fontFamily: effectiveTouchPillRegion.fontFamily,
                fontSize: "1.3rem",
                lineHeight: 1.55,
                fontWeight: 500,
              }}
            >
              {effectiveTouchPillRegion.script}
            </span>
          </div>
        </div>
      )}

      {/* 60fps desktop optical liquid glass reactive cursor */}
      {open && (
        <LiquidGlassCursor
          theme={theme}
          activeRegion={activeRegion}
          containerRef={overlayRef}
        />
      )}
    </div>
  );
}
