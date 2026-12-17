/**
 * The target-lock cursor. A dot marks the exact point, a hexagon trails it,
 * and over anything clickable brackets fly in and say what a click will do.
 */

export type Scene = {
  x: number;
  y: number;
  down: boolean;
  target: Element | null;
  teal: string;
  coral: string;
  dark: boolean;
  now: number;
  /** False when the visitor asks for reduced motion. */
  moving: boolean;
};

const TAU = Math.PI * 2;
export const MONO = "ui-monospace, Consolas, monospace";
const GLYPHS = "<>/{}[]=+*#";
/** How long the brackets take to close in. */
const ACQUIRE_MS = 280;

export function hexPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  turn: number,
) {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = turn + (k / 6) * TAU;
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.closePath();
}

/** The exact point: no lag, so clicking feels precise. */
export function dot(ctx: CanvasRenderingContext2D, s: Scene) {
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 10;
  ctx.fillStyle = ctx.shadowColor = s.target ? s.coral : s.teal;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.down ? 3 : 4, 0, TAU);
  ctx.fill();
  // An outline, so it still shows on a button of its own colour.
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = s.dark ? "#041311" : "#ffffff";
  ctx.stroke();
  ctx.shadowBlur = 10;
}

const isTextField = (el: Element) =>
  el.matches(
    "textarea, input:not([type=submit], [type=button], [type=checkbox], [type=radio])",
  );

/** What a click here would do, in a word. */
function labelFor(el: Element) {
  if (el.matches(".tiles")) return "TAP";
  if (el.matches(".cursor-grab")) return "DRAG";
  if (isTextField(el)) return "TYPE";
  if (el.matches("[type=submit]")) return "SEND";
  if (el.matches("a")) {
    const href = el.getAttribute("href") ?? "";
    if (href.startsWith("mailto:")) return "EMAIL";
    if (href.endsWith(".pdf")) return "RESUME";
    return el.getAttribute("target") === "_blank" ? "OPEN ↗" : "GO →";
  }
  return "CLICK";
}

const limit = (value: number, most: number) =>
  Math.max(-most, Math.min(most, value));

export function createLock() {
  const trail = { x: 0, y: 0 };
  const box = { x: 0, y: 0, w: 34, h: 34 };
  const past: { x: number; y: number }[] = [];
  let started = false;
  let target: Element | null = null;
  let label = "";
  let lockedAt = 0;
  let amount = 0;
  let pressedAt = -Infinity;
  let pressX = 0;
  let pressY = 0;
  let wasDown = false;

  return (ctx: CanvasRenderingContext2D, s: Scene) => {
    if (!started) {
      started = true;
      trail.x = box.x = s.x;
      trail.y = box.y = s.y;
    }
    if (s.down && !wasDown) {
      pressedAt = s.now;
      pressX = s.x;
      pressY = s.y;
    }
    wasDown = s.down;
    if (s.target !== target) {
      target = s.target;
      if (target) {
        lockedAt = s.now;
        label = labelFor(target);
      }
    }

    const follow = s.moving ? 0.24 : 1;
    trail.x += (s.x - trail.x) * follow;
    trail.y += (s.y - trail.y) * follow;

    let to = { x: trail.x, y: trail.y, w: 34, h: 34 };
    const rect = target?.getBoundingClientRect();
    if (rect) {
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      // Lean towards the pointer, like it's magnetic, but never far.
      to = {
        x: cx + limit((s.x - cx) * 0.08, 5),
        y: cy + limit((s.y - cy) * 0.08, 5),
        w: rect.width + 14,
        h: rect.height + 14,
      };
    }
    const glide = s.moving ? 0.28 : 1;
    box.x += (to.x - box.x) * glide;
    box.y += (to.y - box.y) * glide;
    box.w += (to.w - box.w) * glide;
    box.h += (to.h - box.h) * glide;
    amount += ((target ? 1 : 0) - amount) * (s.moving ? 0.22 : 1);

    const typing = !!target && isTextField(target);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.shadowBlur = 10;

    // Roaming: a turning hexagon that stretches as it's dragged along.
    const loose = typing ? 0 : 1 - amount;
    if (loose > 0.01) {
      past.unshift({ x: trail.x, y: trail.y });
      past.length = Math.min(past.length, 9);
      const dx = s.x - trail.x;
      const dy = s.y - trail.y;
      const speed = Math.min(Math.hypot(dx, dy), 90);
      const radius = s.down ? 12 : 17;
      const spin = s.moving ? s.now / 1400 : 0;

      ctx.strokeStyle = ctx.shadowColor = s.teal;
      ctx.lineWidth = 1;
      for (const [step, fade] of [[8, 0.14], [4, 0.3]] as const) {
        const ghost = past[step];
        if (!ghost || speed < 12) continue;
        ctx.globalAlpha = fade * loose;
        hexPath(ctx, ghost.x, ghost.y, radius - step, spin);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(trail.x, trail.y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.scale(1 + speed / 130, 1 - speed / 420);
      ctx.rotate(-Math.atan2(dy, dx));
      ctx.globalAlpha = loose;
      ctx.lineWidth = 1.5;
      hexPath(ctx, 0, 0, radius, spin);
      ctx.stroke();
      // Three coral ticks orbiting the other way.
      ctx.strokeStyle = ctx.shadowColor = s.coral;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = -spin * 2.4 + (i / 3) * TAU;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 6, a, a + 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Locked: four brackets close in, turning, onto whatever is hovered.
    if (amount > 0.01) {
      const age = s.moving ? Math.min((s.now - lockedAt) / ACQUIRE_MS, 1) : 1;
      const closing = Math.pow(1 - age, 3);
      const breathe = s.down ? -3 : s.moving ? Math.sin(s.now / 240) * 1.4 : 0;
      const w = box.w / 2 + breathe + closing * 26;
      const h = box.h / 2 + breathe + closing * 26;
      const arm = Math.min(Math.max(10, box.w * 0.08), 22, w * 0.6, h * 0.8);

      ctx.save();
      ctx.translate(box.x, box.y);
      // Big boxes barely turn, or their corners would swing across the page.
      ctx.rotate(closing * Math.min(0.5, 40 / Math.max(w, h)));
      ctx.globalAlpha = amount;
      ctx.strokeStyle = ctx.shadowColor = s.coral;
      ctx.lineWidth = 2.5;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(sx * w - sx * arm, sy * h);
        ctx.lineTo(sx * w, sy * h);
        ctx.lineTo(sx * w, sy * h - sy * arm);
        ctx.stroke();
      }

      // A flash and one sweep of a scan line as it locks.
      const since = (s.now - lockedAt - ACQUIRE_MS * 0.6) / 420;
      if (s.moving && since > 0 && since < 1) {
        ctx.globalAlpha = (1 - since) * 0.8 * amount;
        ctx.strokeStyle = ctx.shadowColor = s.teal;
        ctx.lineWidth = 1;
        ctx.strokeRect(-box.w / 2, -box.h / 2, box.w, box.h);
        const y = -box.h / 2 + box.h * since;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-box.w / 2, y);
        ctx.lineTo(box.w / 2, y);
        ctx.stroke();
      }
      ctx.restore();

      // The tag, its letters settling out of noise.
      if (target && !typing) {
        const shown = Array.from(label, (char, i) =>
          age > (i + 1) / (label.length + 1) || char === " "
            ? char
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        ).join("");
        ctx.font = `700 10px ${MONO}`;
        ctx.textBaseline = "middle";
        const width = ctx.measureText(label).width + 14;
        // Above the box, or below it when there's no room above. On something
        // big, those are far from where you're looking: stay by the pointer.
        const big = box.w > 240 && box.h > 120;
        const left = big ? s.x + 14 : box.x + w - width;
        const above = box.y - h - 21;
        const x = Math.max(4, Math.min(left, window.innerWidth - width - 4));
        const y = big ? s.y + 18 : above > 4 ? above : box.y + h + 5;
        ctx.globalAlpha = amount;
        ctx.shadowColor = s.coral;
        ctx.fillStyle = s.coral;
        ctx.beginPath();
        ctx.roundRect(x, y, width, 16, 4);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = s.dark ? "#1a0a05" : "#ffffff";
        ctx.fillText(shown, x + 7, y + 8.5);
        ctx.shadowBlur = 10;
      }
    }

    // A hexagon shockwave from each click.
    const wave = (s.now - pressedAt) / 450;
    if (s.moving && wave >= 0 && wave < 1) {
      ctx.globalAlpha = 1 - wave;
      ctx.strokeStyle = ctx.shadowColor = s.coral;
      ctx.lineWidth = 2;
      hexPath(ctx, pressX, pressY, 8 + 46 * Math.sqrt(wave), wave);
      ctx.stroke();
      ctx.strokeStyle = ctx.shadowColor = s.teal;
      ctx.lineWidth = 1;
      hexPath(ctx, pressX, pressY, 4 + 28 * Math.sqrt(wave), -wave);
      ctx.stroke();
    }

    // Over a text field the system's I-beam takes over.
    if (!typing) dot(ctx, s);
  };
}
