"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/** What the robot says, one more line each time it is tapped. */
const LINES = [
  "Hi, human 👋",
  "Got a project?",
  "Let's build it ⚡",
  "Beep boop. Say hi!",
];

export default function WorkTogetherCTA() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [taps, setTaps] = useState(0);
  const line = LINES[taps % LINES.length];

  // The eyes follow the pointer, only while the card is on screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const look = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      const x = clamp((e.clientX - (box.left + box.width / 2)) / 220);
      const y = clamp((e.clientY - (box.top + 90)) / 220);
      root.style.setProperty("--look-x", `${x * 7}px`);
      root.style.setProperty("--look-y", `${y * 5}px`);
    };
    const events = ["pointermove", "pointerdown"] as const;
    const unlisten = () =>
      events.forEach((name) => window.removeEventListener(name, look));
    const seen = new IntersectionObserver(([entry]) => {
      unlisten();
      if (entry.isIntersecting) {
        events.forEach((name) =>
          window.addEventListener(name, look, { passive: true }),
        );
      }
    });
    seen.observe(root);

    return () => {
      seen.disconnect();
      unlisten();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="ctaGroup mx-auto flex w-full max-w-70 flex-col items-center self-center text-center"
    >
      <button
        type="button"
        aria-label="Say hi to the robot"
        onClick={() => setTaps((n) => n + 1)}
        className="ctaBot"
      >
        <span className="ctaReadout" aria-live="polite">
          <span key={line} className="ctaType">
            {line}
          </span>
        </span>

        <span key={taps} className={taps > 0 ? "ctaHop" : "ctaStill"}>
          <svg width="200" height="196" viewBox="0 0 200 196" aria-hidden="true">
            <defs>
              <clipPath id="ctaVisorClip">
                <rect x="64" y="56" width="72" height="42" rx="17" />
              </clipPath>
            </defs>

            {/* hex projector, as under the hologram */}
            {[62, 44, 26].map((r, i) => (
              <polygon
                key={r}
                className="ctaHex"
                style={{ animationDelay: `${(2 - i) * 0.25}s` }}
                points={`${100 + r},176 ${100 + r / 2},${176 + r * 0.22} ${100 - r / 2},${176 + r * 0.22} ${100 - r},176 ${100 - r / 2},${176 - r * 0.22} ${100 + r / 2},${176 - r * 0.22}`}
              />
            ))}
            <polygon className="ctaLight" points="56,176 144,176 118,150 82,150" />

            <g className="ctaFloat">
              {/* antenna */}
              <path className="ctaWire" d="M100 42 V24" />
              <circle className="ctaPing" cx="100" cy="19" r="6" />
              <circle className="ctaTip" cx="100" cy="19" r="5" />

              {/* head */}
              <rect className="ctaShell" x="42" y="62" width="14" height="30" rx="6" />
              <rect className="ctaShell" x="144" y="62" width="14" height="30" rx="6" />
              <rect className="ctaShell" x="53" y="42" width="94" height="72" rx="26" />
              <rect className="ctaVisor" x="64" y="56" width="72" height="42" rx="17" />
              <g clipPath="url(#ctaVisorClip)">
                <rect className="ctaScan" x="64" y="52" width="72" height="3" />
              </g>
              <g className="ctaEyes">
                <g className="ctaBlink">
                  <rect x="79" y="68" width="12" height="18" rx="6" />
                  <rect x="109" y="68" width="12" height="18" rx="6" />
                </g>
                <path className="ctaSmile" d="M77 82 q8 -13 16 0 M107 82 q8 -13 16 0" />
              </g>

              {/* neck, body and power core */}
              <path className="ctaWire" d="M92 118 H108" />
              <path className="ctaShell" d="M68 123 H132 L122 150 Q120 155 114 155 H86 Q80 155 78 150 Z" />
              <polygon className="ctaCore" points="109,138 104.5,145.8 95.5,145.8 91,138 95.5,130.2 104.5,130.2" />

              {/* floating hands; the right one waves */}
              <rect className="ctaShell" x="44" y="124" width="15" height="21" rx="7.5" />
              <g className="ctaWave">
                <rect className="ctaShell" x="147" y="108" width="17" height="23" rx="8.5" />
                <path className="ctaWire" d="M149 122 l-6 -5" />
              </g>
            </g>
          </svg>
        </span>
      </button>

      <h3 className="mt-3 mb-2 text-[21px] font-bold text-(--foreground)">
        Want to work together?
      </h3>
      <p className="mb-5 text-[13.5px] leading-relaxed text-(--muted)">
        Got a project, a role, or just want to chat — I&apos;d love to hear from
        you.
      </p>
      <Link
        href="/contact"
        className="ctaLink inline-flex items-center gap-1.5 rounded-full border border-(--accent-2) bg-(--accent-2) px-5 py-2.5 text-sm font-semibold text-(--accent-2-text) transition-all duration-250 hover:-translate-y-px hover:border-(--accent-2-hover) hover:bg-(--accent-2-hover)"
      >
        Get in touch <span aria-hidden="true">→</span>
      </Link>

      <style>{`
        .ctaBot {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          width: 200px;
          cursor: pointer;
          border-radius: 16px;
          outline: none;
        }
        .ctaBot:focus-visible {
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 45%, transparent);
        }
        .ctaBot svg { display: block; overflow: visible; }

        .ctaReadout {
          display: inline-flex;
          align-items: center;
          height: 30px;
          padding: 0 14px;
          border: 1px solid color-mix(in srgb, var(--accent) 60%, transparent);
          border-radius: 8px;
          background: color-mix(in srgb, var(--accent) 10%, var(--background));
          box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 35%, transparent);
          font-family: var(--font-mono, monospace);
          font-size: 12.5px;
          font-weight: 600;
          color: var(--foreground);
          white-space: nowrap;
        }
        .ctaReadout::before { content: ">"; margin-right: 7px; color: var(--accent-2); }
        .ctaReadout::after { content: ""; width: 6px; height: 13px; margin-left: 4px; background: var(--accent); animation: ctaCaretKf 1s steps(1) infinite; }
        .ctaType { animation: ctaTypeKf 0.7s steps(16) both; }
        @keyframes ctaTypeKf { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
        @keyframes ctaCaretKf { 50% { opacity: 0; } }

        .ctaStill, .ctaHop { display: block; }
        .ctaHop { animation: ctaHopKf 0.6s cubic-bezier(0.34, 1.56, 0.64, 1); }
        @keyframes ctaHopKf { 35% { transform: translateY(-14px) scale(1.04, 0.97); } 70% { transform: translateY(0) scale(0.98, 1.02); } }

        .ctaShell {
          fill: color-mix(in srgb, var(--accent) 16%, var(--background));
          stroke: var(--accent);
          stroke-width: 1.8;
          stroke-linejoin: round;
        }
        .ctaWire { fill: none; stroke: var(--accent); stroke-width: 4; stroke-linecap: round; }
        .ctaVisor { fill: #031110; stroke: var(--accent-2); stroke-width: 1.2; }
        .ctaScan { fill: #5eead4; opacity: 0.25; animation: ctaScanKf 3s linear infinite; }
        @keyframes ctaScanKf { to { transform: translateY(52px); } }

        .ctaEyes {
          fill: #5eead4;
          filter: drop-shadow(0 0 5px #2dd4bf);
          transform: translate(var(--look-x, 0px), var(--look-y, 0px));
          transition: transform 0.15s ease-out;
        }
        .ctaBlink { transform-origin: 100px 77px; animation: ctaBlinkKf 4.5s infinite; }
        @keyframes ctaBlinkKf { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
        .ctaSmile { fill: none; stroke: #5eead4; stroke-width: 4.5; stroke-linecap: round; opacity: 0; }
        /* Happy eyes while you're on the robot or the button, and on a tap. */
        .ctaGroup:hover .ctaSmile, .ctaGroup:focus-within .ctaSmile { opacity: 1; }
        .ctaGroup:hover .ctaBlink, .ctaGroup:focus-within .ctaBlink { opacity: 0; }

        .ctaTip { fill: var(--accent-2); filter: drop-shadow(0 0 7px var(--accent-2)); }
        .ctaPing { fill: none; stroke: var(--accent-2); stroke-width: 1.5; transform-origin: 100px 19px; animation: ctaPingKf 1.8s ease-out infinite; }
        @keyframes ctaPingKf { from { transform: scale(0.8); opacity: 0.9; } to { transform: scale(2.8); opacity: 0; } }
        .ctaCore { fill: var(--accent-2); filter: drop-shadow(0 0 6px var(--accent-2)); animation: ctaGlowKf 2s ease-in-out infinite; }
        @keyframes ctaGlowKf { 50% { opacity: 0.45; } }

        .ctaFloat {
          animation: ctaFloatKf 4s ease-in-out infinite;
          filter: drop-shadow(0 0 10px color-mix(in srgb, var(--accent) 45%, transparent));
        }
        @keyframes ctaFloatKf { 50% { transform: translateY(-7px); } }
        .ctaWave { transform-origin: 150px 134px; animation: ctaWaveKf 2.6s ease-in-out infinite; }
        @keyframes ctaWaveKf { 0%, 55%, 100% { transform: rotate(0deg); } 65%, 85% { transform: rotate(-18deg); } 75%, 93% { transform: rotate(16deg); } }
        .ctaGroup:hover .ctaWave, .ctaGroup:focus-within .ctaWave { animation-duration: 1.1s; }

        .ctaHex { fill: none; stroke: var(--accent); stroke-width: 1.2; opacity: 0.25; animation: ctaHexKf 2.4s ease-in-out infinite; }
        @keyframes ctaHexKf { 50% { opacity: 0.85; } }
        .ctaLight { fill: var(--accent); opacity: 0.12; }

        @media (prefers-reduced-motion: reduce) {
          .ctaGroup * { animation: none !important; transition: none !important; }
          .ctaPing { display: none; }
        }
      `}</style>
    </div>
  );
}
