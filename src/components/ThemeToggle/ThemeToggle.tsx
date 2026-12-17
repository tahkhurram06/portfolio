"use client";

import { useSyncExternalStore } from "react";

function applyTheme(isDark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.classList.toggle("light", !isDark);
}

// The class on <html> is the source of truth, so the toggle can't disagree
// with what's shown.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  // Follow the device while the visitor hasn't picked a theme themselves.
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const follow = () => {
    try {
      if (localStorage.getItem("theme")) return;
    } catch {
      return;
    }
    applyTheme(system.matches);
  };
  system.addEventListener("change", follow);

  return () => {
    observer.disconnect();
    system.removeEventListener("change", follow);
  };
}

const getIsDark = () => document.documentElement.classList.contains("dark");
// Unknown on the server and during hydration.
const getServerIsDark = () => null;

export default function ThemeToggle() {
  const isDark = useSyncExternalStore<boolean | null>(
    subscribe,
    getIsDark,
    getServerIsDark,
  );
  const mounted = isDark !== null;

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !isDark;

    const commit = () => {
      applyTheme(next);
      try {
        localStorage.setItem("theme", next ? "dark" : "light");
      } catch {
        // theme just won't persist across reloads in this session
      }
    };

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Circular reveal, expanding from the button, via the View
    // Transitions API. Browsers without support (or reduced-motion
    // users) just get the instant swap — commit() is the whole
    // behavior either way, the animation is a progressive enhancement
    // layered on top of it.
    if (prefersReduced || !document.startViewTransition) {
      commit();
      return;
    }

    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = document.startViewTransition(commit);

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        mounted ? `Switch to ${isDark ? "light" : "dark"} mode` : "Toggle theme"
      }
      className="relative flex h-9 w-16 shrink-0 items-center rounded-full border px-1 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      style={{
        borderColor: "var(--surface-border)",
        backgroundColor: "var(--surface-bg)",
      }}
    >
      <span
        className="flex h-7 w-7 items-center justify-center rounded-full text-sm shadow-sm transition-transform duration-300 ease-out"
        style={{
          backgroundColor: "var(--pill-active-to)",
          transform: mounted && isDark ? "translateX(28px)" : "translateX(0px)",
        }}
      >
        {mounted ? (isDark ? "🌙" : "☀️") : null}
      </span>
    </button>
  );
}