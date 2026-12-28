/**
 * Single asset & integration config for GranthaPulse landing page.
 * Replace `indiaGateGlb` with a hosted GLB path (e.g. "/landing/india-gate.glb")
 * exported from Sketchfab:
 * https://sketchfab.com/3d-models/india-gate-3d-model-architectural-landmark-daa27889f86d444d9c47a64db3fd6613
 * When null, the museum-grade procedural 3D India Gate renders with zero network 404s.
 */
export const ASSETS = {
  indiaGateGlb: null as string | null,
  sunImage: "/landing/Sun_bf90ca8e.webp",
  moonImage: "/landing/Moon_746da25d.webp",
} as const;

export type ThemeMode = "light" | "dark";

export interface ActiveRegion {
  state: string;
  script: string;
  code: string;
  fontFamily: string;
  labelOffset?: [number, number];
}

export const ACTIVE_REGIONS: readonly ActiveRegion[] = [
  {
    state: "Delhi",
    script: "हिन्दी",
    code: "hi-IN",
    fontFamily: "var(--font-noto-serif-devanagari), 'Noto Serif Devanagari', serif",
    labelOffset: [26, -2],
  },
  {
    state: "West Bengal",
    script: "বাংলা",
    code: "bn-IN",
    fontFamily: "var(--font-noto-serif-bengali), 'Noto Serif Bengali', serif",
    labelOffset: [-12, 34],
  },
  {
    state: "Tamil Nadu",
    script: "தமிழ்",
    code: "ta-IN",
    fontFamily: "var(--font-noto-sans-tamil), 'Noto Sans Tamil', sans-serif",
    labelOffset: [-2, 10],
  },
  {
    state: "Telangana",
    script: "తెలుగు",
    code: "te-IN",
    fontFamily: "var(--font-noto-sans-telugu), 'Noto Sans Telugu', sans-serif",
    labelOffset: [0, 0],
  },
  {
    state: "Maharashtra",
    script: "मराठी",
    code: "mr-IN",
    fontFamily: "var(--font-noto-serif-devanagari), 'Noto Serif Devanagari', serif",
    labelOffset: [-6, -4],
  },
  {
    state: "Gujarat",
    script: "ગુજરાતી",
    code: "gu-IN",
    fontFamily: "var(--font-noto-sans-gujarati), 'Noto Sans Gujarati', sans-serif",
    labelOffset: [4, -4],
  },
  {
    state: "Karnataka",
    script: "ಕನ್ನಡ",
    code: "kn-IN",
    fontFamily: "var(--font-noto-sans-kannada), 'Noto Sans Kannada', sans-serif",
    labelOffset: [-14, 10],
  },
  {
    state: "Kerala",
    script: "മലയാളം",
    code: "ml-IN",
    fontFamily: "var(--font-noto-sans-malayalam), 'Noto Sans Malayalam', sans-serif",
    labelOffset: [-34, 8],
  },
  {
    state: "Punjab",
    script: "ਪੰਜਾਬੀ",
    code: "pa-IN",
    fontFamily: "var(--font-noto-sans-gurmukhi), 'Noto Sans Gurmukhi', sans-serif",
    labelOffset: [0, 8],
  },
  {
    state: "Odisha",
    script: "ଓଡ଼ିଆ",
    code: "or-IN",
    fontFamily: "var(--font-noto-sans-oriya), 'Noto Sans Oriya', sans-serif",
    labelOffset: [0, 4],
  },
] as const;

export const ACTIVE_REGION_MAP: ReadonlyMap<string, ActiveRegion> = new Map(
  ACTIVE_REGIONS.map((region) => [region.state, region]),
);

export interface SelectLanguageDetail {
  code: string;
  state: string;
  script: string;
}

export function dispatchSelectLanguage(
  region: ActiveRegion,
  onSelectLanguage?: (code: string) => void,
): void {
  const detail: SelectLanguageDetail = {
    code: region.code,
    state: region.state,
    script: region.script,
  };
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<SelectLanguageDetail>("granthapulse:select-language", {
        detail,
      }),
    );
  }
  onSelectLanguage?.(region.code);
}
