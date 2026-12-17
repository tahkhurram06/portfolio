"use client";

import { useEffect, useRef } from "react";
import { createLock, MONO, type Scene } from "./lock";
import { createXray } from "./xray";

/** Storage can be blocked; the tip then just shows again. */
const tipSeen = () => {
  try {
    return sessionStorage.getItem("cursorTip") === "seen";
  } catch {
    return false;
  }
};
const rememberTip = () => {
  try {
    sessionStorage.setItem("cursorTip", "seen");
  } catch {
    // see tipSeen
  }
};

/** What the cursor locks on to. Add `data-cursor-hover` to anything else. */
const INTERACTIVE =
  'a, button, input, textarea, select, label, summary, [role="button"], [data-cursor-hover], .tiles, .cursor-grab';

const LENS = 110;
/** How long the Shift tip stays beside the pointer, once per visit. */
const TIP_MS = 5000;

/**
 * The site's cursor, for mouse users: a target lock, and an X-ray view of the
 * page while Shift is held.
 */
export default function Cursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lock = createLock();
    const xray = createXray();
    const scene: Scene = {
      x: -100,
      y: -100,
      down: false,
      target: null,
      teal: "",
      coral: "",
      dark: true,
      now: 0,
      moving: true,
    };
    const readTheme = () => {
      const css = getComputedStyle(root);
      scene.teal = css.getPropertyValue("--accent").trim();
      scene.coral = css.getPropertyValue("--accent-2").trim();
      scene.dark = root.classList.contains("dark");
    };
    readTheme();
    const themed = new MutationObserver(readTheme);
    themed.observe(root, { attributes: true, attributeFilter: ["class"] });

    let shift = false;
    let lens = 0;
    let tipFrom: number | undefined;
    let tipDone = tipSeen();

    const locate = (e: PointerEvent) => {
      scene.target = (e.target as Element).closest?.(INTERACTIVE) ?? null;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      scene.x = e.clientX;
      scene.y = e.clientY;
      locate(e);
      // Hidden only once there's something to replace it with.
      root.setAttribute("data-cursor", "");
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) {
        scene.x = scene.y = -100;
        scene.target = null;
      }
    };
    const onDown = (e: PointerEvent) => {
      // A press can arrive before any movement does.
      onMove(e);
      scene.down = true;
    };
    const onUp = () => {
      scene.down = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Shift") return;
      // Not while typing capitals.
      const typing = (e.target as Element).closest?.("input, textarea");
      shift = e.type === "keydown" && !typing;
    };
    const onBlur = () => {
      shift = false;
      scene.down = false;
    };

    let frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(window.innerWidth * dpr);
      const height = Math.round(window.innerHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The mouse isn't over the window.
      if (scene.x < 0) return;

      scene.now = now;
      scene.moving = !calm.matches;
      if (scene.target && !scene.target.isConnected) scene.target = null;

      const open = shift ? (scene.down ? LENS * 1.6 : LENS) : 0;
      lens += (open - lens) * (scene.moving ? 0.22 : 1);
      if (lens > 4) {
        xray(ctx, scene, lens);
      } else {
        lock(ctx, scene);
      }

      if (shift && !tipDone) {
        tipDone = true;
        rememberTip();
      }
      if (!tipDone && !document.querySelector(".intro")) {
        tipFrom ??= now;
        const age = now - tipFrom;
        if (age > TIP_MS) {
          tipDone = true;
          rememberTip();
        } else if (!scene.target) {
          ctx.globalAlpha = Math.min(1, age / 300, (TIP_MS - age) / 600) * 0.9;
          ctx.shadowBlur = 0;
          ctx.font = `600 11px ${MONO}`;
          ctx.textBaseline = "middle";
          ctx.fillStyle = scene.teal;
          ctx.fillText("hold Shift to X-ray", scene.x + 24, scene.y + 26);
        }
      }
    };
    frame = requestAnimationFrame(draw);

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerover", locate);
    window.addEventListener("pointerout", onOut);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(frame);
      themed.disconnect();
      root.removeAttribute("data-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", locate);
      window.removeEventListener("pointerout", onOut);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      data-cursor-layer
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-100001 h-full w-full"
    />
  );
}
