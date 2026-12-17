"use client";

import { useEffect, useRef } from "react";

/** The hexagon grid behind every page, with a glow that follows the mouse. */
export default function HexGridBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let frame = 0;

    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--x", `${e.clientX}px`);
        el.style.setProperty("--y", `${e.clientY}px`);
      });
    };

    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={containerRef} className="hexbg" aria-hidden="true">
      <div className="hexbg__grid" />
      <div className="hexbg__glow" />
    </div>
  );
}
