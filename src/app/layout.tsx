import type { Metadata, Viewport } from "next";
import { IntroOverlay } from "@/components/IntroOverlay";
import {
  Cormorant_Garamond,
  Instrument_Sans,
  JetBrains_Mono,
  Newsreader,
  Noto_Sans_Gujarati,
  Noto_Sans_Gurmukhi,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
  Noto_Sans_Oriya,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Noto_Serif_Bengali,
  Noto_Serif_Devanagari,
} from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant-garamond",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-serif-devanagari",
  display: "swap",
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-serif-bengali",
  display: "swap",
});

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-tamil",
  display: "swap",
});

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ["telugu", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-telugu",
  display: "swap",
});

const notoSansGujarati = Noto_Sans_Gujarati({
  subsets: ["gujarati", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-gujarati",
  display: "swap",
});

const notoSansKannada = Noto_Sans_Kannada({
  subsets: ["kannada", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-kannada",
  display: "swap",
});

const notoSansMalayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-malayalam",
  display: "swap",
});

const notoSansGurmukhi = Noto_Sans_Gurmukhi({
  subsets: ["gurmukhi", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-gurmukhi",
  display: "swap",
});

const notoSansOriya = Noto_Sans_Oriya({
  subsets: ["oriya", "latin"],
  weight: ["500", "600"],
  variable: "--font-noto-sans-oriya",
  display: "swap",
});

const appFontVariables = [
  cormorantGaramond.variable,
  newsreader.variable,
  instrumentSans.variable,
  jetbrainsMono.variable,
  notoSerifDevanagari.variable,
  notoSerifBengali.variable,
  notoSansTamil.variable,
  notoSansTelugu.variable,
  notoSansGujarati.variable,
  notoSansKannada.variable,
  notoSansMalayalam.variable,
  notoSansGurmukhi.variable,
  notoSansOriya.variable,
].join(" ");

export const metadata: Metadata = {
  title: "GranthaPulse — The Living Library",
  description:
    "A multilingual active recall reading sanctuary powered by eleven Sarvam AI products.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const INTRO_GATE_SCRIPT = `try{var s=localStorage.getItem("granthapulse_intro_seen")==="1";var k=sessionStorage.getItem("granthapulse_intro_skipped_session")==="1";var r=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(!s&&!k&&!r){document.documentElement.setAttribute("data-gp-intro","pending");}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={appFontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_GATE_SCRIPT }} />
      </head>
      <body>
        <IntroOverlay />
        {children}
      </body>
    </html>
  );
}
