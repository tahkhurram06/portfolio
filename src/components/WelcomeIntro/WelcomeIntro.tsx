"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "../Logo/Logo";

const GREETING = "Welcome to my portfolio";
/** Pause on the finished greeting before opening up. */
const HOLD_MS = 350;
const EXIT_MS = 800;
const EASE = "cubic-bezier(0.7, 0, 0.2, 1)";

/** A full-screen cover with a hexagon of the given radius cut out of it. */
function hexHole(radius: number) {
  const corners = Array.from({ length: 7 }, (_, k) => {
    const angle = ((k % 6) / 6) * Math.PI * 2;
    const x = (Math.cos(angle) * radius).toFixed(1);
    const y = (Math.sin(angle) * radius).toFixed(1);
    return `calc(50% + ${x}px) calc(50% + ${y}px)`;
  });
  return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${corners.join(", ")})`;
}

/**
 * The first-visit welcome: the logo draws itself, the greeting types in, then
 * a hexagon opens onto the page while the logo flies into the navbar.
 *
 * The drawing and typing are plain CSS (see .intro in globals.css) so they
 * start with the first paint. Shown once per session; a click, key press or
 * scroll skips it.
 */
export default function WelcomeIntro() {
  const rootRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const curtain = curtainRef.current;
    const ring = ringRef.current;
    const logo = logoRef.current;
    const text = textRef.current;
    if (!root || !curtain || !ring || !logo || !text) return;
    // Already hidden by CSS for repeat visits and reduced motion.
    if (getComputedStyle(root).display === "none") return;

    let cancelled = false;
    let leaving = false;
    let timer = 0;
    let navLogo: SVGElement | null = null;

    const exit = async () => {
      if (leaving || cancelled) return;
      leaving = true;
      try {
        sessionStorage.setItem("introSeen", "true");
      } catch {
        // storage blocked: it will simply play again next visit
      }
      root.style.pointerEvents = "none";

      const timing: KeyframeAnimationOptions = {
        duration: EXIT_MS,
        easing: EASE,
        fill: "forwards",
      };
      // Big enough for the hexagon's flat sides to clear the screen corners.
      const radius = Math.hypot(window.innerWidth, window.innerHeight) * 0.65;
      ring.style.width = ring.style.height = `${radius * 2}px`;

      const animations = [
        curtain.animate(
          { clipPath: [hexHole(0), hexHole(radius)] },
          timing,
        ),
        ring.animate(
          {
            transform: [
              "translate(-50%, -50%) scale(0)",
              "translate(-50%, -50%) scale(1)",
            ],
            opacity: [1, 0.2],
          },
          timing,
        ),
        text.animate({ opacity: [1, 0] }, { duration: 220, fill: "forwards" }),
      ];

      navLogo = document.querySelector<SVGElement>(
        'header a[aria-label="Taha Khurram — Home"] svg',
      );
      const from = logo.getBoundingClientRect();
      const to = navLogo?.getBoundingClientRect();
      if (navLogo && to?.height) {
        navLogo.style.visibility = "hidden";
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        animations.push(
          logo.animate(
            {
              transform: [
                "none",
                `translate(${dx}px, ${dy}px) scale(${to.height / from.height})`,
              ],
            },
            timing,
          ),
        );
      } else {
        animations.push(logo.animate({ opacity: [1, 0] }, timing));
      }

      await Promise.allSettled(animations.map((a) => a.finished));
      if (navLogo) navLogo.style.visibility = "";
      if (!cancelled) setDone(true);
    };

    // Leave once the CSS drawing and typing have finished.
    Promise.allSettled(
      root
        .getAnimations({ subtree: true })
        .filter((a) => (a as CSSAnimation).animationName !== "introFailsafe")
        .map((a) => a.finished),
    ).then(() => {
      if (!cancelled) timer = window.setTimeout(exit, HOLD_MS);
    });

    const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    events.forEach((name) =>
      window.addEventListener(name, exit, { passive: true }),
    );

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, exit));
      if (navLogo) navLogo.style.visibility = "";
    };
  }, []);

  if (done) return null;

  return (
    <div ref={rootRef} className="intro" aria-hidden="true">
      <div ref={curtainRef} className="intro__curtain">
        <div className="hexbg__grid" />
      </div>

      <svg ref={ringRef} className="intro__ring" viewBox="-1 -1 2 2">
        <polygon points="1,0 0.5,0.866 -0.5,0.866 -1,0 -0.5,-0.866 0.5,-0.866" />
      </svg>

      <div className="intro__center">
        <div ref={logoRef}>
          <Logo className="intro__logo h-36 w-36 sm:h-44 sm:w-44" />
        </div>
        <p
          ref={textRef}
          className="px-6 text-center font-mono text-[17px] font-semibold sm:text-[22px]"
        >
          {Array.from(GREETING, (char, i) => (
            <span
              key={i}
              className="intro__char"
              style={{ animationDelay: `${750 + i * 30}ms` }}
            >
              {char}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
