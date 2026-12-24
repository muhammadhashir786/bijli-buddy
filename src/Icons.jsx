import React from "react";

const baseProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true"
};

export function Icon({ name, className = "", size = 20 }) {
  const props = { ...baseProps, width: size, height: size, className, viewBox: "0 0 24 24" };

  switch (name) {
    case "bolt":
      return (
        <svg {...props}>
          <path d="M13 2 4.5 13.5H11L10 22l9.5-12H13z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "home":
      return (
        <svg {...props}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      );
    case "calculator":
      return (
        <svg {...props}>
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <path d="M8 7.5h8" />
          <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01" strokeWidth="2.4" />
        </svg>
      );
    case "trend":
      return (
        <svg {...props}>
          <path d="M3 16.5 9.5 10l4 4L21 6.5" />
          <path d="M15.5 6.5H21V12" />
        </svg>
      );
    case "scan":
      return (
        <svg {...props}>
          <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
          <path d="M7 12h10" />
          <path d="M9 8.5h6M9 15.5h4" opacity="0.6" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg {...props}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "arrow-up-right":
      return (
        <svg {...props}>
          <path d="M7 17 17 7M9 7h8v8" />
        </svg>
      );
    case "pin":
      return (
        <svg {...props}>
          <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case "bell":
      return (
        <svg {...props}>
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9Z" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
      );
    case "info":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
      );
    case "sparkle":
      return (
        <svg {...props}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
          <path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z" opacity="0.7" />
        </svg>
      );
    case "plus":
      return (
        <svg {...props}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "trash":
      return (
        <svg {...props}>
          <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case "upload":
      return (
        <svg {...props}>
          <path d="M12 16V4M7 9l5-5 5 5" />
          <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <path d="M5 12.5 9.5 17 19 7.5" />
        </svg>
      );
    case "copy":
      return (
        <svg {...props}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case "bulb":
      return (
        <svg {...props}>
          <path d="M9 18h6M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.2 1.3 1.4 2.1h4.2c.2-.8.7-1.6 1.4-2.1A6 6 0 0 0 12 3Z" />
        </svg>
      );
    case "fan":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="2" />
          <path d="M12 10c0-3.5 2.5-6 4.5-4.5S15 10 12 10ZM14 12c3.5 0 6 2.5 4.5 4.5S14 15 14 12ZM12 14c0 3.5-2.5 6-4.5 4.5S9 14 12 14ZM10 12c-3.5 0-6-2.5-4.5-4.5S10 9 10 12Z" />
        </svg>
      );
    case "snow":
      return (
        <svg {...props}>
          <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
        </svg>
      );
    case "fridge":
      return (
        <svg {...props}>
          <rect x="6" y="3" width="12" height="18" rx="2" />
          <path d="M6 10h12M9.5 6.5v1.5M9.5 13v2.5" />
        </svg>
      );
    case "tv":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="12" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      );
    case "droplet":
      return (
        <svg {...props}>
          <path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3Z" />
        </svg>
      );
    case "washer":
      return (
        <svg {...props}>
          <rect x="4" y="3" width="16" height="18" rx="2.5" />
          <path d="M4 8h16" />
          <circle cx="12" cy="14" r="4" />
          <path d="M8 5.5h.01M11 5.5h.01" strokeWidth="2.4" />
        </svg>
      );
    case "flame":
      return (
        <svg {...props}>
          <path d="M12 3c2 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-4 2.5-5.5C9.5 10 11 10 11 10c-.5-2 0-4.5 1-7Z" />
        </svg>
      );
    case "laptop":
      return (
        <svg {...props}>
          <rect x="4" y="5" width="16" height="11" rx="2" />
          <path d="M2 19h20" />
        </svg>
      );
    case "iron":
      return (
        <svg {...props}>
          <path d="M4 17h16c0-5-3.5-8-9-8H6l-2 8Z" />
          <path d="M9 9V6.5A1.5 1.5 0 0 1 10.5 5h4" />
        </svg>
      );
    case "microwave":
      return (
        <svg {...props}>
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <rect x="6" y="9" width="9" height="6" rx="1" />
          <path d="M18 9.5h.01M18 12.5h.01" strokeWidth="2.4" />
        </svg>
      );
    case "rupee":
      return (
        <svg {...props}>
          <path d="M7 5h10M7 9.5h10M11 5c3 0 4.5 1.8 4.5 4.2 0 2.6-2 4.3-5.2 4.3H8l6.5 6.5" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...props}>
          <path d="M4 7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1h-1a2 2 0 0 0 0 4h1v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" />
          <path d="M18 10h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2" />
        </svg>
      );
    case "reset":
      return (
        <svg {...props}>
          <path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5" />
          <path d="M4 4v4.5h4.5" />
        </svg>
      );
    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M20.2 14.3A8.5 8.5 0 0 1 9.7 3.8a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M13 2 4.5 13.5H11L10 22l9.5-12H13z" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

export function HeroIllustration() {
  return (
    <div className="hero-art" aria-label="Illustration of an energy-efficient home with warm glowing lights">
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-float-chip hero-chip-top" aria-hidden="true">
        <span className="chip-dot" />
        <span>Smart energy plan</span>
      </div>
      <div className="hero-float-chip hero-chip-bottom" aria-hidden="true">
        <Icon name="bolt" size={13} />
        <span>Est. savings up to 12%</span>
      </div>
      <svg
        className="hero-scene"
        viewBox="0 0 360 230"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="windowGlow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#ffe599" />
            <stop offset="100%" stopColor="#ffb21a" />
          </radialGradient>
          <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e655c" />
            <stop offset="100%" stopColor="#0f3e38" />
          </linearGradient>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fdfcf8" />
            <stop offset="100%" stopColor="#ebe8dc" />
          </linearGradient>
          <linearGradient id="sunOrb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffd766" />
            <stop offset="100%" stopColor="#ff9f1a" />
          </linearGradient>
          <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Orbit rings */}
        <circle cx="180" cy="118" r="96" stroke="#ffffff" strokeOpacity="0.09" strokeWidth="1.2" strokeDasharray="5 6" />
        <circle cx="180" cy="118" r="132" stroke="#ffffff" strokeOpacity="0.05" strokeWidth="1" />

        {/* Sun / energy badge */}
        <circle cx="260" cy="60" r="24" fill="url(#sunOrb)" filter="url(#softGlow)" />
        <path d="M262 47l-9 13h6.5l-1.5 11 9.5-13.5h-6.5L262 47Z" fill="#0e3b36" />

        {/* Twinkles */}
        <path d="M90 58l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="#ffd973" fillOpacity="0.85" />
        <circle cx="118" cy="44" r="2.2" fill="#9fd6c8" fillOpacity="0.7" />
        <circle cx="298" cy="108" r="2.5" fill="#ffd973" fillOpacity="0.6" />

        {/* Ground line */}
        <rect x="34" y="186" width="292" height="4" rx="2" fill="#3a7268" />
        <rect x="64" y="190" width="232" height="2" rx="1" fill="#235149" opacity="0.7" />

        {/* Trees / foliage silhouettes */}
        <ellipse cx="90" cy="166" rx="22" ry="20" fill="#1b5950" />
        <rect x="88" y="172" width="4" height="14" rx="2" fill="#0f3934" />
        <ellipse cx="272" cy="170" rx="17" ry="16" fill="#1b5950" />
        <rect x="270.5" y="174" width="3" height="12" rx="1.5" fill="#0f3934" />

        {/* House body */}
        <rect x="114" y="112" width="132" height="74" rx="6" fill="url(#wallGrad)" />
        {/* Roof */}
        <path d="M100 118 180 62l80 56a5 5 0 0 1-3 9H103a5 5 0 0 1-3-9Z" fill="url(#roofGrad)" stroke="#ffb21a" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Solar panel hint on roof */}
        <path d="M148 92l20-14 24 14-20 14-24-14Z" fill="#0a2926" stroke="#6cc4b3" strokeWidth="1.2" opacity="0.9" />
        <path d="M158 85l24 14M160 99l20-14" stroke="#6cc4b3" strokeWidth="0.9" opacity="0.65" />

        {/* Warm glowing windows */}
        <rect x="132" y="132" width="28" height="26" rx="5" fill="url(#windowGlow)" stroke="#e09a12" strokeWidth="2" />
        <path d="M146 132v26M132 145h28" stroke="#c98508" strokeWidth="1.5" opacity="0.7" />
        <rect x="200" y="132" width="28" height="26" rx="5" fill="url(#windowGlow)" stroke="#e09a12" strokeWidth="2" />
        <path d="M214 132v26M200 145h28" stroke="#c98508" strokeWidth="1.5" opacity="0.7" />

        {/* Door */}
        <path d="M167 186v-34a13 13 0 0 1 26 0v34h-26Z" fill="#0e3b36" />
        <circle cx="187" cy="166" r="2.2" fill="#ffb21a" />
        {/* Step */}
        <rect x="160" y="183" width="40" height="4" rx="2" fill="#c9c3b1" />
      </svg>
    </div>
  );
}

