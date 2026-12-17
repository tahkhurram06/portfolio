"use client";

import { useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "../../lib/usePrefersReducedMotion";
import { SHAPES, orbitPoint, type Point } from "./shapes";

/** Particles on a large canvas, on a phone-sized one, and the fewest we'll
 * drop to when a device can't keep up. */
const COUNT = 1700;
const SMALL_COUNT = 1200;
const MIN_COUNT = 700;
/** Seconds each shape is held before moving on. */
const HOLD_S = 4;
/** Camera distance: smaller means stronger perspective. */
const FOCAL = 3.4;
/** Looking slightly down on the scene, in radians. */
const PITCH = 0.3;
const STIFFNESS = 55;
const DAMPING = 11;
const TAU = Math.PI * 2;
/** Radians turned per pixel dragged. */
const TURN = 0.011;
/** Seconds a shape stays where you left it before drifting back. */
const REST_S = 1.6;

type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Screen-space push away from the pointer, in px. */
  ox: number;
  oy: number;
  target: Point;
  /** Where it heads once `delay` runs out. */
  next: Point | null;
  delay: number;
  size: number;
  phase: number;
};

/** A glowing dot, drawn once and then stamped for every particle. */
function makeSprite(color: string, dark: boolean) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 24;
  const ctx = sprite.getContext("2d")!;
  const glow = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
  // Additive glow reads well on the dark theme; on white it just washes out,
  // so the light theme gets a mostly solid dot.
  glow.addColorStop(0, dark ? "#ffffff" : color);
  glow.addColorStop(dark ? 0.2 : 0.42, color);
  glow.addColorStop(0.5, `${color}${dark ? "55" : "66"}`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 24, 24);
  return sprite;
}

/**
 * A particle "hologram" that assembles into the logo, then walks through the
 * stack: interface, API, database, live on the web. Move over it to scatter
 * the particles, drag to turn it, click to skip ahead.
 */
export default function StackHologram() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const showRef = useRef<((index: number) => void) | null>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const count = canvas.clientWidth < 360 ? SMALL_COUNT : COUNT;
    const clouds = SHAPES.map((shape) => shape.build(count));

    // Start scattered, so the first time it scrolls into view it assembles.
    const particles: Particle[] = clouds[activeRef.current].map((target) => {
      const around = Math.random() * TAU;
      const up = Math.acos(Math.random() * 2 - 1);
      const far = 1.6 + Math.random();
      return {
        x: reducedMotion ? target.x : Math.sin(up) * Math.cos(around) * far,
        y: reducedMotion ? target.y : Math.cos(up) * far,
        z: reducedMotion ? target.z : Math.sin(up) * Math.sin(around) * far,
        vx: 0,
        vy: 0,
        vz: 0,
        ox: 0,
        oy: 0,
        target,
        next: null,
        delay: 0,
        size: 0.7 + Math.random() * 0.7,
        phase: Math.random() * TAU,
      };
    });

    // A loose ring of dust that keeps circling, whatever the shape.
    const dust = Array.from({ length: 70 }, () => ({
      angle: Math.random() * TAU,
      radius: 1.05 + Math.random() * 0.3,
      height: (Math.random() - 0.5) * 0.3,
      speed: 0.12 + Math.random() * 0.22,
    }));

    let size = 0;
    let dark = true;
    let colors: string[] = [];
    let sprites: HTMLCanvasElement[] = [];
    let time = 0;
    let held = 0;
    let yaw = 0;
    let spin = 0; // momentum after a flick, in radians per second
    let lift = 0; // extra pitch from dragging up and down
    let rest = 0;
    let tiltX = 0;
    let tiltY = 0;
    let shock = 1; // 0 to 1 while the ripple from a change is spreading
    let pointer: { x: number; y: number } | null = null;
    let drag: {
      id: number;
      x: number;
      y: number;
      at: number;
      travelled: number;
    } | null = null;
    let frame = 0;
    let last = 0;
    // How many particles get drawn, and a running average of the frame time.
    // The clouds are shuffled, so drawing fewer thins a shape evenly.
    let drawn = count;
    let pace = 1 / 60;

    const readTheme = () => {
      const root = document.documentElement;
      const css = getComputedStyle(root);
      const read = (name: string) => css.getPropertyValue(name).trim();
      dark = root.classList.contains("dark");
      colors = [
        read("--accent"),
        read("--accent-mid"),
        read("--accent-2"),
      ];
      sprites = colors.map((color) => makeSprite(color, dark));
    };

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, size, size);
      const unit = size * 0.32;
      const cx = size / 2;
      const cy = size * 0.42;
      const turn = yaw + tiltX;
      const cosY = Math.cos(turn);
      const sinY = Math.sin(turn);
      const cosX = Math.cos(PITCH + tiltY + lift);
      const sinX = Math.sin(PITCH + tiltY + lift);

      const project = (x: number, y: number, z: number) => {
        const x1 = x * cosY + z * sinY;
        const z1 = z * cosY - x * sinY;
        const y1 = y * cosX - z1 * sinX;
        const depth = y * sinX + z1 * cosX;
        const scale = FOCAL / (FOCAL + depth);
        return {
          x: cx + x1 * unit * scale,
          y: cy + y1 * unit * scale,
          depth,
          scale,
        };
      };

      /* --- projector: a beam of light rising from a hexagon pad --- */
      const floor = 0.98;
      const base = project(0, floor, 0);
      const beam = ctx.createLinearGradient(0, base.y, 0, cy - unit * 0.4);
      beam.addColorStop(0, `${colors[0]}${dark ? "38" : "26"}`);
      beam.addColorStop(1, `${colors[0]}00`);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.8 + Math.sin(time * 3) * 0.12;
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(base.x - unit * 0.3, base.y);
      ctx.lineTo(base.x - unit * 0.95, cy - unit * 0.4);
      ctx.lineTo(base.x + unit * 0.95, cy - unit * 0.4);
      ctx.lineTo(base.x + unit * 0.3, base.y);
      ctx.fill();

      const corner = (radius: number, k: number) => {
        const angle = (k / 6) * TAU + time * 0.2;
        return project(
          Math.cos(angle) * radius,
          floor,
          Math.sin(angle) * radius,
        );
      };
      [0.8, 0.56, 0.32].forEach((radius, ring) => {
        ctx.globalAlpha = [0.55, 0.3, 0.75][ring];
        ctx.strokeStyle = colors[0];
        ctx.lineWidth = ring === 1 ? 1 : 1.5;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const p = corner(radius, k);
          if (k === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });

      // A coral spark running round the outer hexagon.
      const lap = (time * 1.6) % 6;
      const from = corner(0.8, Math.floor(lap));
      const to = corner(0.8, Math.floor(lap) + 1);
      const along = lap % 1;
      ctx.globalAlpha = 1;
      ctx.drawImage(
        sprites[2],
        from.x + (to.x - from.x) * along - 7,
        from.y + (to.y - from.y) * along - 7,
        14,
        14,
      );

      if (dark) ctx.globalCompositeOperation = "lighter";

      for (const mote of dust) {
        const angle = mote.angle + time * mote.speed;
        const p = project(
          Math.cos(angle) * mote.radius,
          mote.height,
          Math.sin(angle) * mote.radius,
        );
        const d = size * 0.012 * p.scale;
        ctx.globalAlpha = Math.max(0.12, 0.5 - p.depth * 0.25);
        ctx.drawImage(sprites[0], p.x - d / 2, p.y - d / 2, d, d);
      }

      /* --- the particles --- */
      const scanY = cy - unit + ((time * 0.42) % 1) * unit * 2.3;
      const reach = size * 0.15;
      const relax = Math.exp(-6 * dt);

      for (let i = 0; i < drawn; i++) {
        const particle = particles[i];
        const wobble = Math.sin(time * 2.2 + particle.phase) * 0.007;
        const p = project(
          particle.x + wobble,
          particle.y + wobble,
          particle.z,
        );

        // No scattering while dragging, so the shape holds as it turns.
        if (pointer && !drag) {
          const dx = p.x + particle.ox - pointer.x;
          const dy = p.y + particle.oy - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < reach && distance > 0.01) {
            const push = ((1 - distance / reach) * 900 * dt) / distance;
            particle.ox += dx * push;
            particle.oy += dy * push;
          }
        }
        particle.ox *= relax;
        particle.oy *= relax;

        const x = p.x + particle.ox;
        const y = p.y + particle.oy;
        // Hologram scan line: particles flare as it passes over them.
        const scan = Math.max(0, 1 - Math.abs(y - scanY) / (unit * 0.13));
        const d =
          size * 0.018 * particle.size * p.scale * (1 + scan * 0.6);
        ctx.globalAlpha = Math.min(
          1,
          Math.max(0.18, 0.78 - p.depth * 0.45) + scan * 0.35,
        );
        ctx.drawImage(
          sprites[particle.target.color],
          x - d / 2,
          y - d / 2,
          d,
          d,
        );
      }

      if (shock < 1) {
        ctx.globalAlpha = (1 - shock) * 0.6;
        ctx.strokeStyle = colors[2];
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, unit * (0.3 + shock * 1.1), 0, TAU);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const show = (index: number) => {
      const current = (index + SHAPES.length) % SHAPES.length;
      activeRef.current = current;
      setActive(current);
      held = 0;

      particles.forEach((particle, i) => {
        const next = clouds[current][i];
        if (reducedMotion) {
          Object.assign(particle, { target: next, x: next.x, y: next.y });
          particle.z = next.z;
          return;
        }
        particle.next = next;
        // Staggered left to right, so the change sweeps across the shape.
        particle.delay = (next.x + 1.2) * 0.17 + Math.random() * 0.12;
      });

      if (reducedMotion) draw(0);
      else shock = 0;
    };
    showRef.current = show;

    const step = (dt: number) => {
      time += dt;
      shock = Math.min(1, shock + dt * 1.4);
      // Resting the mouse on it, or holding it, pauses the tour.
      if (!pointer && !drag) held += dt;
      if (held > HOLD_S) show(activeRef.current + 1);

      if (!drag) {
        rest = Math.max(0, rest - dt);
        spin *= Math.exp(-3 * dt);
        yaw += spin * dt;
        if (rest === 0) {
          lift *= Math.exp(-2.5 * dt);
          if (SHAPES[activeRef.current].spins) {
            yaw += dt * 0.55;
          } else {
            // Ease back to a gentle sway, taking the short way round.
            const off = Math.sin(time * 0.75) * 0.42 - yaw;
            yaw +=
              Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 2.5);
          }
        }

        // Lean towards a hovering mouse.
        const leanX = pointer ? (pointer.x / size - 0.5) * -0.6 : 0;
        const leanY = pointer ? (pointer.y / size - 0.5) * -0.45 : 0;
        tiltX += (leanX - tiltX) * Math.min(1, dt * 5);
        tiltY += (leanY - tiltY) * Math.min(1, dt * 5);
      }

      for (const particle of particles) {
        if (particle.next) {
          particle.delay -= dt;
          if (particle.delay <= 0) {
            particle.target = particle.next;
            particle.next = null;
            // Kick it loose with a swirl before the spring reels it in.
            particle.vx += (Math.random() - 0.5) * 2.4 - particle.z * 1.8;
            particle.vy += (Math.random() - 0.5) * 2.4;
            particle.vz += (Math.random() - 0.5) * 2.4 + particle.x * 1.8;
          }
        }
        const { target } = particle;
        const goal =
          target.orbit === undefined
            ? target
            : orbitPoint(target.orbit + time * 0.8);
        particle.vx +=
          ((goal.x - particle.x) * STIFFNESS - particle.vx * DAMPING) * dt;
        particle.vy +=
          ((goal.y - particle.y) * STIFFNESS - particle.vy * DAMPING) * dt;
        particle.vz +=
          ((goal.z - particle.z) * STIFFNESS - particle.vz * DAMPING) * dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.z += particle.vz * dt;
      }
    };

    const tick = (now: number) => {
      const elapsed = last ? (now - last) / 1000 : 1 / 60;
      const dt = Math.min(elapsed, 1 / 30);
      pace += (Math.min(elapsed, 0.1) - pace) * 0.04;
      if (pace > 1 / 45) drawn = Math.max(MIN_COUNT, drawn - 12);
      else if (pace < 1 / 55) drawn = Math.min(count, drawn + 4);
      last = now;
      step(dt);
      draw(dt);
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };

    const resize = () => {
      size = canvas.clientWidth;
      // Soft glowing dots don't need full retina resolution.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = canvas.height = Math.round(size * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (size) draw(0);
    };

    const locate = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onDown = (e: PointerEvent) => {
      // One finger at a time, main mouse button only.
      if (drag || e.button !== 0) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        at: e.timeStamp,
        travelled: 0,
      };
      spin = 0;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (drag && e.pointerId !== drag.id) return;
      pointer = locate(e);
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      const seconds = Math.max((e.timeStamp - drag.at) / 1000, 1 / 120);
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.at = e.timeStamp;
      drag.travelled += Math.hypot(dx, dy);
      // Negative, so the side facing you follows your hand.
      const turned = -dx * TURN;
      yaw += turned;
      spin = Math.max(-8, Math.min(8, turned / seconds));
      // Fingers moving up or down are scrolling the page.
      if (e.pointerType === "mouse") {
        lift = Math.max(-0.8, Math.min(0.8, lift + dy * TURN * 0.7));
      }
      if (reducedMotion) draw(0);
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.travelled < 6) {
        spin = 0;
        show(activeRef.current + 1);
      } else {
        rest = REST_S;
        // Held still before letting go: no flick.
        if (e.timeStamp - drag.at > 80) spin = 0;
      }
      drag = null;
      // A finger leaves no hover behind.
      if (e.pointerType !== "mouse") pointer = null;
    };
    const onLeave = () => {
      if (drag) rest = REST_S;
      pointer = null;
      drag = null;
    };

    readTheme();
    resize();

    const sized = new ResizeObserver(resize);
    sized.observe(canvas);
    const themed = new MutationObserver(() => {
      readTheme();
      draw(0);
    });
    themed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Only animate while it's on screen.
    const seen = new IntersectionObserver(([entry]) => {
      if (reducedMotion) return;
      if (!entry.isIntersecting) stop();
      else if (!frame) frame = requestAnimationFrame(tick);
    });
    seen.observe(canvas);

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);

    return () => {
      stop();
      sized.disconnect();
      themed.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
      showRef.current = null;
    };
  }, [reducedMotion]);

  const { name, detail } = SHAPES[active];

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute -top-[6%] -left-[6%] h-[112%] w-[112%] cursor-grab touch-pan-y select-none [mask-image:radial-gradient(closest-side,black_80%,transparent)] active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute inset-x-0 -bottom-3 flex flex-col items-center gap-1">
        <p
          key={name}
          className="animate-fade-up rounded-full border border-(--surface-border) bg-(--background)/85 px-3.5 py-1 font-mono text-[11.5px] whitespace-nowrap text-(--muted)"
        >
          <span className="font-bold text-(--accent)">{name}</span> · {detail}
        </p>
        <div className="pointer-events-auto flex">
          {SHAPES.map((shape, i) => (
            <button
              key={shape.name}
              type="button"
              onClick={() => showRef.current?.(i)}
              aria-label={`Show ${shape.name}`}
              aria-pressed={i === active}
              className="group/dot flex h-7 items-center px-1.5 focus-visible:outline-none"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-(--accent) ${i === active ? "w-5 bg-(--accent-2)" : "w-1.5 bg-(--surface-border-hover) group-hover/dot:bg-(--accent)"}`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
