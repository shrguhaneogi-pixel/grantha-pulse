import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function GranthaArchMark({ className = "", ...props }: IconProps) {
  return (
    <svg
      className={`ll-brand-mark ${className}`.trim()}
      viewBox="0 0 48 48"
      width="44"
      height="44"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Living pulse crest */}
      <path
        d="M12.5 11.2H18.2L20.1 6.8L22.6 13.8L24.9 5.5L26.9 11.2H35.5"
        stroke="#B8863B"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Upper stepped sandstone tiers */}
      <rect
        x="14.5"
        y="12.2"
        width="19"
        height="3.2"
        fill="#E8D5B5"
        stroke="#253252"
        strokeWidth="1.15"
      />
      <rect
        x="12.2"
        y="15.4"
        width="23.6"
        height="3"
        fill="#DEC49B"
        stroke="#253252"
        strokeWidth="1.15"
      />
      {/* Main India Gate pier body */}
      <path
        d="M10.5 18.4H37.5V20.8H35.2V34.2H12.8V20.8H10.5V18.4Z"
        fill="#E8D5B5"
        stroke="#253252"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Cornice shadow strip */}
      <path
        d="M12.8 20.8H35.2"
        stroke="#253252"
        strokeWidth="1"
      />
      {/* Subtle masonry courses */}
      <path
        d="M12.8 25H18.5M29.5 25H35.2M12.8 29.2H18.5M29.5 29.2H35.2"
        stroke="#B8863B"
        strokeWidth="0.75"
        opacity="0.75"
      />
      {/* Left & right pilasters */}
      <line x1="15.6" y1="20.8" x2="15.6" y2="34.2" stroke="#253252" strokeWidth="0.95" />
      <line x1="32.4" y1="20.8" x2="32.4" y2="34.2" stroke="#253252" strokeWidth="0.95" />
      {/* Medallions */}
      <circle cx="17.1" cy="23.1" r="1" fill="#FAF7F1" stroke="#253252" strokeWidth="0.75" />
      <circle cx="30.9" cy="23.1" r="1" fill="#FAF7F1" stroke="#253252" strokeWidth="0.75" />
      {/* Central arch cutout */}
      <path
        d="M18.6 34.2V27.6C18.6 24.4 21 22 24 22C27 22 29.4 24.4 29.4 27.6V34.2H18.6Z"
        fill="#FAF7F1"
        stroke="#253252"
        strokeWidth="1.2"
      />
      {/* Inner arch depth */}
      <path
        d="M20.2 34.2V28C20.2 25.6 21.9 23.7 24 23.7C26.1 23.7 27.8 25.6 27.8 28V34.2"
        stroke="#B8863B"
        strokeWidth="0.85"
        opacity="0.85"
      />
      {/* Open folio book base — terracotta cover */}
      <path
        d="M5 35.2C11.2 33.4 18.2 34.5 24 39.2C29.8 34.5 36.8 33.4 43 35.2L44 38.4C37.2 36.8 30.2 37.9 24 42.4C17.8 37.9 10.8 36.8 4 38.4L5 35.2Z"
        fill="#C4532E"
        stroke="#1C1A17"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Open folio book pages */}
      <path
        d="M6.4 33.2C12 31.6 18.4 32.8 24 37.4C29.6 32.8 36 31.6 41.6 33.2L42.2 35.7C36.4 34.1 29.8 35.3 24 39.6C18.2 35.3 11.6 34.1 5.8 35.7L6.4 33.2Z"
        fill="#FAF7F1"
        stroke="#1C1A17"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Page crease lines */}
      <path
        d="M7.6 34.6C12.8 33.3 18.6 34.4 24 38.5M40.4 34.6C35.2 33.3 29.4 34.4 24 38.5"
        stroke="#B8863B"
        strokeWidth="0.7"
        opacity="0.8"
      />
      {/* Center spine */}
      <line x1="24" y1="37.4" x2="24" y2="42.4" stroke="#1C1A17" strokeWidth="1.1" />
    </svg>
  );
}

export function JudgeDemoIcon({
  loading = false,
  className = "",
  ...props
}: IconProps & { loading?: boolean }) {
  return (
    <svg
      className={`ll-judge-demo-svg ${loading ? "is-loading" : ""} ${className}`.trim()}
      viewBox="0 0 112 36"
      width="102"
      height="32"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Subtle open book accent behind waveform & hand */}
      <g opacity="0.48">
        <path
          d="M40.5 23.5C45 21.8 49.5 22.4 53.5 25.4C57.5 22.4 62 21.8 66.5 23.5V29.6C62 28.2 57.5 28.8 53.5 31.4C49.5 28.8 45 28.2 40.5 29.6V23.5Z"
          stroke="#F6DEC0"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <line x1="53.5" y1="25.4" x2="53.5" y2="31.4" stroke="#F6DEC0" strokeWidth="1" />
      </g>

      {/* White pulse waveform */}
      <path
        className="ll-judge-pulse-line"
        d="M12 19.5H24.5L28 11.5L32.2 27.5L36.2 7.5L40.4 23.2L43.2 18.8H51.5"
        stroke="#FAF7F1"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Four-point gold sparkle */}
      <path
        d="M45.5 7.5L46.4 10.2L49.1 11.1L46.4 12L45.5 14.7L44.6 12L41.9 11.1L44.6 10.2L45.5 7.5Z"
        fill="#F6D88C"
      />

      {/* Click burst rays around pointer fingertip */}
      <g stroke="#FAF7F1" strokeWidth="1.35" strokeLinecap="round" opacity="0.95">
        <line x1="54" y1="12.5" x2="54" y2="15.1" />
        <line x1="49.2" y1="14.5" x2="51.1" y2="16.4" />
        <line x1="58.8" y1="14.5" x2="56.9" y2="16.4" />
        <line x1="48.5" y1="19.6" x2="50.9" y2="19.2" />
      </g>

      {/* Clicking pointer hand */}
      <path
        d="M54.2 18.2C54.2 17.3 55 16.6 55.9 16.8C56.7 17 57.2 17.7 57.5 18.5L59 22.8C59.3 22 60.2 21.5 61 21.9C61.6 22.2 61.9 22.8 62.1 23.4C62.5 22.7 63.4 22.4 64.1 22.8C64.6 23.1 64.9 23.7 65 24.3C65.6 23.8 66.5 23.8 67 24.4C67.4 24.9 67.6 25.8 67.5 26.8C67.3 29.3 66.2 31.3 64 32.3C61.7 33.4 58.9 33.1 56.9 31.4L53.8 28.4C53.2 27.8 53.2 26.9 53.8 26.3C54.4 25.7 55.4 25.8 56 26.4L57.2 27.4L54.3 19.2C54.2 18.8 54.2 18.5 54.2 18.2Z"
        fill="#FAF7F1"
        stroke="#1C1A17"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Angled white gavel */}
      <g transform="translate(82 14.5) rotate(36)">
        <rect
          x="-5.8"
          y="-3.4"
          width="11.6"
          height="5.2"
          rx="1.2"
          stroke="#FAF7F1"
          strokeWidth="1.4"
        />
        <line x1="-3.4" y1="-3.4" x2="-3.4" y2="1.8" stroke="#FAF7F1" strokeWidth="1.15" />
        <line x1="3.4" y1="-3.4" x2="3.4" y2="1.8" stroke="#FAF7F1" strokeWidth="1.15" />
        <rect
          x="-1.2"
          y="1.8"
          width="2.4"
          height="9.8"
          rx="1"
          stroke="#FAF7F1"
          strokeWidth="1.3"
        />
      </g>
      {/* Gavel base */}
      <path
        d="M71.5 24.4H81.5"
        stroke="#FAF7F1"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M70 26.6H83"
        stroke="#F6DEC0"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

export function ReadListenIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      className={`ll-tab-svg ${className}`.trim()}
      viewBox="0 0 48 48"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Circular parchment medallion */}
      <circle
        cx="24"
        cy="24"
        r="20.5"
        fill="#FAF7F1"
        stroke="#B8863B"
        strokeWidth="1.5"
      />
      {/* Left & right delicate gold pulse waveforms */}
      <path
        d="M2.5 24V24M4.8 21.8V26.2M7.1 20V28M40.9 20V28M43.2 21.8V26.2M45.5 24V24"
        stroke="#B8863B"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Headphone cord peeking bottom right */}
      <path
        d="M35.5 30.2C35.2 35.6 29.8 38.2 26.6 35.2"
        stroke="#1C1A17"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Headphone arch */}
      <path
        d="M11.6 24.5C11.6 15.8 17.1 10.6 24 10.6C30.9 10.6 36.4 15.8 36.4 24.5"
        stroke="#C4532E"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M11.6 24.5C11.6 15.8 17.1 10.6 24 10.6C30.9 10.6 36.4 15.8 36.4 24.5"
        stroke="#1C1A17"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Left & right earcups */}
      <rect
        x="8.8"
        y="20.8"
        width="4.6"
        height="8.6"
        rx="2.1"
        fill="#C4532E"
        stroke="#1C1A17"
        strokeWidth="1.15"
      />
      <rect
        x="34.6"
        y="20.8"
        width="4.6"
        height="8.6"
        rx="2.1"
        fill="#C4532E"
        stroke="#1C1A17"
        strokeWidth="1.15"
      />
      <line x1="11.1" y1="22.8" x2="11.1" y2="27.4" stroke="#E8D5B5" strokeWidth="1" strokeLinecap="round" />
      <line x1="36.9" y1="22.8" x2="36.9" y2="27.4" stroke="#E8D5B5" strokeWidth="1" strokeLinecap="round" />
      {/* Mini vermilion pulse above open book */}
      <path
        d="M19.5 16.8H21.6L22.6 14.3L24 18.6L25.4 14.9L26.3 16.8H28.5"
        stroke="#C4532E"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Open book cover */}
      <path
        d="M13.5 32.8L24 34.4L34.5 32.8V21.2L24 22.8L13.5 21.2V32.8Z"
        fill="#C4532E"
        stroke="#1C1A17"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Open book pages */}
      <path
        d="M14.7 20C18.4 19.2 21.4 19.9 24 22.2C26.6 19.9 29.6 19.2 33.3 20V31.4C29.6 30.6 26.6 31.3 24 33.5C21.4 31.3 18.4 30.6 14.7 31.4V20Z"
        fill="#FFFFFF"
        stroke="#1C1A17"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <line x1="24" y1="22.2" x2="24" y2="33.5" stroke="#1C1A17" strokeWidth="1.05" />
      {/* Subtle text lines */}
      <g stroke="#B8863B" strokeWidth="0.9" strokeLinecap="round">
        <line x1="16.8" y1="23.2" x2="21.8" y2="23.8" />
        <line x1="16.8" y1="25.6" x2="21.8" y2="26.2" />
        <line x1="16.8" y1="28" x2="21.2" y2="28.5" />
        <line x1="26.2" y1="23.8" x2="31.2" y2="23.2" />
        <line x1="26.2" y1="26.2" x2="31.2" y2="25.6" />
        <line x1="26.8" y1="28.5" x2="31.2" y2="28" />
      </g>
    </svg>
  );
}

export function VoiceRecallIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      className={`ll-tab-svg ${className}`.trim()}
      viewBox="0 0 48 48"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Circular parchment medallion */}
      <circle
        cx="24"
        cy="24"
        r="20.5"
        fill="#FAF7F1"
        stroke="#B8863B"
        strokeWidth="1.5"
      />
      {/* Speaking profile silhouette */}
      <path
        d="M8.5 14.5C11.4 16.2 12.6 18.8 12.6 21.3L14.5 24.4C14.8 25 14.4 25.5 13.7 25.6L12.7 25.8L13.1 27.6C13.3 28.4 12.6 29.1 11.7 29.4L10.8 29.8C10.9 31.8 10.2 33.4 9 34.8"
        stroke="#253252"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Vermilion voice wave arcs */}
      <g stroke="#C4532E" strokeWidth="1.15" strokeLinecap="round">
        <path d="M16 25.2C16.7 26.2 16.7 27.5 16 28.5" />
        <path d="M18 24.2C19.2 25.8 19.2 27.9 18 29.5" />
        <path d="M20 23.1C21.6 25.3 21.6 28.4 20 30.6" />
      </g>
      {/* Lit torch flame */}
      <path
        d="M24 10.5C26 13.2 27.3 15.2 27.3 17.2C27.3 19.2 25.8 20.6 24 20.6C22.2 20.6 20.7 19.2 20.7 17.2C20.7 15.2 22 13.2 24 10.5Z"
        fill="#C4532E"
        stroke="#1C1A17"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M24 13.8C25.1 15.3 25.6 16.5 25.6 17.6C25.6 18.7 24.9 19.5 24 19.5C23.1 19.5 22.4 18.7 22.4 17.6C22.4 16.5 22.9 15.3 24 13.8Z"
        fill="#F6D88C"
      />
      {/* Subtle spark rays */}
      <g stroke="#B8863B" strokeWidth="1" strokeLinecap="round">
        <line x1="24" y1="8.2" x2="24" y2="9.6" />
        <line x1="18.8" y1="11.2" x2="19.9" y2="12.2" />
        <line x1="29.2" y1="11.2" x2="28.1" y2="12.2" />
      </g>
      {/* Torch handle */}
      <path
        d="M21 20.8H27L26.2 23.2H21.8L21 20.8Z"
        fill="#D4B892"
        stroke="#1C1A17"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 23.2H25.8L25 35.6C24.9 36.2 23.1 36.2 23 35.6L22.2 23.2Z"
        fill="#B8863B"
        stroke="#1C1A17"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Checklist speech bubble */}
      <path
        d="M30.2 12.6H39.4C40.6 12.6 41.5 13.5 41.5 14.7V20.2C41.5 21.4 40.6 22.3 39.4 22.3H33.5L30.5 24.7V22.3H30.2C29 22.3 28.1 21.4 28.1 20.2V14.7C28.1 13.5 29 12.6 30.2 12.6Z"
        fill="#FFFFFF"
        stroke="#253252"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path d="M30.2 15.8L31.1 16.7L32.7 15" stroke="#C4532E" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="34.1" y1="15.9" x2="39.2" y2="15.9" stroke="#253252" strokeWidth="1" strokeLinecap="round" />
      <path d="M30.2 19.3L31.1 20.2L32.7 18.5" stroke="#C4532E" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="34.1" y1="19.4" x2="38.2" y2="19.4" stroke="#253252" strokeWidth="1" strokeLinecap="round" />
      {/* Brain recall emblem */}
      <path
        d="M30.5 31.8C29.3 31.6 28.6 30.6 28.8 29.4C29 28.4 29.8 27.6 30.8 27.5C31.3 26.3 32.6 25.6 34 25.9C35.3 25.4 36.8 26 37.5 27.2C38.8 27.4 39.7 28.6 39.5 30C39.3 31.1 38.4 31.9 37.2 32.1C36.6 33.1 35.4 33.6 34.2 33.3C32.8 33.7 31.2 33.1 30.5 31.8Z"
        fill="#FFFFFF"
        stroke="#253252"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M32.4 28.3C33.4 29 33.4 30.5 32.4 31.2M34.6 28C35.9 29 35.9 30.7 34.6 31.7"
        stroke="#C4532E"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DocsDictateStudioIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      className={`ll-tab-svg ${className}`.trim()}
      viewBox="0 0 48 48"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Rounded-square parchment frame */}
      <rect
        x="5.5"
        y="5.5"
        width="37"
        height="37"
        rx="8.5"
        fill="#FAF7F1"
        stroke="#B8863B"
        strokeWidth="1.5"
      />
      {/* Left & right delicate gold pulse waveforms */}
      <path
        d="M2.2 22V26M4 19.5V28.5M44 19.5V28.5M45.8 22V26"
        stroke="#B8863B"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Back stacked document page */}
      <path
        d="M11.2 15.8L22.5 13.8L25 29.8L13.7 31.8L11.2 15.8Z"
        fill="#F2DEC1"
        stroke="#253252"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Front document page */}
      <rect
        x="14.5"
        y="12.4"
        width="14.5"
        height="20.4"
        rx="1.2"
        fill="#FFFFFF"
        stroke="#253252"
        strokeWidth="1.15"
      />
      {/* Vermilion header strip & doc lines */}
      <rect x="16.8" y="15.2" width="5.8" height="1.7" rx="0.6" fill="#C4532E" />
      <g stroke="#253252" strokeWidth="0.95" strokeLinecap="round">
        <line x1="16.8" y1="19.2" x2="26.5" y2="19.2" />
        <line x1="16.8" y1="21.8" x2="24.2" y2="21.8" />
        <line x1="16.8" y1="24.4" x2="22.8" y2="24.4" />
      </g>
      {/* Pulse line on document */}
      <path
        d="M16.4 29.2H18.1L19.1 26.8L20.4 30.8L21.6 27.6L22.4 29.2H24"
        stroke="#C4532E"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Angled pen */}
      <g transform="translate(28.8 22.8) rotate(42)">
        <rect
          x="-1.6"
          y="-5.8"
          width="3.2"
          height="9.4"
          rx="0.8"
          fill="#E8D5B5"
          stroke="#1C1A17"
          strokeWidth="1"
        />
        <path d="M-1.6 3.6L0 7.2L1.6 3.6H-1.6Z" fill="#FAF7F1" stroke="#1C1A17" strokeWidth="1" strokeLinejoin="round" />
        <line x1="-1.6" y1="-3.4" x2="1.6" y2="-3.4" stroke="#C4532E" strokeWidth="1" />
      </g>
      {/* Retro studio microphone top-right */}
      <g>
        <rect
          x="32.4"
          y="9.8"
          width="5.2"
          height="8.2"
          rx="2.6"
          fill="#FAF7F1"
          stroke="#253252"
          strokeWidth="1.1"
        />
        <line x1="33.4" y1="12.2" x2="36.6" y2="12.2" stroke="#C4532E" strokeWidth="0.9" />
        <line x1="33.4" y1="14.2" x2="36.6" y2="14.2" stroke="#C4532E" strokeWidth="0.9" />
        <path
          d="M31 15.8C31 18.2 32.8 20 35 20C37.2 20 39 18.2 39 15.8"
          stroke="#253252"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line x1="35" y1="20" x2="35" y2="22.8" stroke="#253252" strokeWidth="1.1" />
        <line x1="32.6" y1="22.8" x2="37.4" y2="22.8" stroke="#253252" strokeWidth="1.1" strokeLinecap="round" />
      </g>
      {/* Compact cassette / tape recorder bottom-right */}
      <g>
        <rect
          x="24.8"
          y="29.4"
          width="14.6"
          height="9.4"
          rx="1.6"
          fill="#D4B892"
          stroke="#1C1A17"
          strokeWidth="1.1"
        />
        <rect x="26.6" y="31.2" width="11" height="4.2" rx="0.8" fill="#FAF7F1" stroke="#1C1A17" strokeWidth="0.85" />
        <circle cx="29.6" cy="33.3" r="1.1" fill="#1C1A17" />
        <circle cx="34.6" cy="33.3" r="1.1" fill="#1C1A17" />
        <path d="M27.6 38.8L28.6 36.8H35.6L36.6 38.8H27.6Z" fill="#B8863B" stroke="#1C1A17" strokeWidth="0.85" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function CrossBookConnectionsIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      className={`ll-tab-svg ${className}`.trim()}
      viewBox="0 0 48 48"
      width="36"
      height="36"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      {/* Outer parchment ring with dashed gold network */}
      <circle
        cx="24"
        cy="24"
        r="19.5"
        fill="#FAF7F1"
        stroke="#B8863B"
        strokeWidth="1.2"
        strokeDasharray="2.6 2.2"
      />
      {/* Inner geometric dashed network ring */}
      <circle
        cx="24"
        cy="24"
        r="9.2"
        stroke="#B8863B"
        strokeWidth="1"
        strokeDasharray="2.2 2"
      />
      {/* Connecting spokes */}
      <g stroke="#B8863B" strokeWidth="1" strokeDasharray="2 1.8">
        <line x1="14" y1="14" x2="34" y2="34" />
        <line x1="34" y1="14" x2="14" y2="34" />
        <line x1="24" y1="5" x2="24" y2="43" />
      </g>
      {/* Network nodes */}
      <circle cx="24" cy="24" r="2.2" fill="#FAF7F1" stroke="#B8863B" strokeWidth="1.1" />
      <circle cx="24" cy="14.8" r="1.4" fill="#FAF7F1" stroke="#B8863B" strokeWidth="1" />
      <circle cx="24" cy="33.2" r="1.4" fill="#FAF7F1" stroke="#B8863B" strokeWidth="1" />
      <circle cx="14.8" cy="24" r="1.4" fill="#FAF7F1" stroke="#B8863B" strokeWidth="1" />
      <circle cx="33.2" cy="24" r="1.4" fill="#FAF7F1" stroke="#B8863B" strokeWidth="1" />

      {/* Top-left open book */}
      <g>
        <path
          d="M6.4 10.6C9.2 9.8 11.4 10.3 13.2 11.9C15 10.3 17.2 9.8 20 10.6V17.4C17.2 16.6 15 17.1 13.2 18.6C11.4 17.1 9.2 16.6 6.4 17.4V10.6Z"
          fill="#FFFFFF"
          stroke="#253252"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <line x1="13.2" y1="11.9" x2="13.2" y2="18.6" stroke="#253252" strokeWidth="0.95" />
        <line x1="8.2" y1="12.7" x2="11.6" y2="13.1" stroke="#B8863B" strokeWidth="0.75" />
        <line x1="8.2" y1="14.6" x2="11.6" y2="15" stroke="#B8863B" strokeWidth="0.75" />
        <line x1="14.8" y1="13.1" x2="18.2" y2="12.7" stroke="#B8863B" strokeWidth="0.75" />
        <line x1="14.8" y1="15" x2="18.2" y2="14.6" stroke="#B8863B" strokeWidth="0.75" />
      </g>

      {/* Top-right open book with vermilion bookmark */}
      <g>
        <path
          d="M28 10.6C30.8 9.8 33 10.3 34.8 11.9C36.6 10.3 38.8 9.8 41.6 10.6V17.4C38.8 16.6 36.6 17.1 34.8 18.6C33 17.1 30.8 16.6 28 17.4V10.6Z"
          fill="#FFFFFF"
          stroke="#253252"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <line x1="34.8" y1="11.9" x2="34.8" y2="18.6" stroke="#253252" strokeWidth="0.95" />
        <path d="M37.5 10.2V14.4L38.6 13.5L39.7 14.4V10.2" fill="#C4532E" />
      </g>

      {/* Bottom-left open book */}
      <g>
        <path
          d="M6.4 30.6C9.2 29.8 11.4 30.3 13.2 31.9C15 30.3 17.2 29.8 20 30.6V37.4C17.2 36.6 15 37.1 13.2 38.6C11.4 37.1 9.2 36.6 6.4 37.4V30.6Z"
          fill="#FFFFFF"
          stroke="#253252"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <line x1="13.2" y1="31.9" x2="13.2" y2="38.6" stroke="#253252" strokeWidth="0.95" />
        <line x1="8.2" y1="32.7" x2="11.6" y2="33.1" stroke="#B8863B" strokeWidth="0.75" />
        <line x1="8.2" y1="34.6" x2="11.6" y2="35" stroke="#B8863B" strokeWidth="0.75" />
        <line x1="14.8" y1="33.1" x2="18.2" y2="32.7" stroke="#B8863B" strokeWidth="0.75" />
        <line x1="14.8" y1="35" x2="18.2" y2="34.6" stroke="#B8863B" strokeWidth="0.75" />
      </g>

      {/* Bottom-right open book with terracotta/vermilion cover */}
      <g>
        <path
          d="M28.2 31.4L34.8 33.4L41.4 31.4V38.2L34.8 40.4L28.2 38.2V31.4Z"
          fill="#C4532E"
          stroke="#1C1A17"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        <path
          d="M29.4 30.6C31.6 29.9 33.4 30.4 34.8 32C36.2 30.4 38 29.9 40.2 30.6V37C38 36.3 36.2 36.8 34.8 38.4C33.4 36.8 31.6 36.3 29.4 37V30.6Z"
          fill="#FAF7F1"
          stroke="#1C1A17"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        <line x1="34.8" y1="32" x2="34.8" y2="38.4" stroke="#1C1A17" strokeWidth="0.9" />
      </g>
    </svg>
  );
}
