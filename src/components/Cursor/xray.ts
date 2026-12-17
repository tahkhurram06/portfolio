import { dot, MONO, type Scene } from "./lock";

const TAU = Math.PI * 2;

/** Writes text down a box, a line at a time, centred in each line's height. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, box: DOMRect, leading: number) {
  const lines = Math.max(1, Math.round(box.height / leading));
  const words = text.split(/\s+/);
  ctx.textBaseline = "middle";
  let line = "";
  let row = 0;
  for (const word of words) {
    const longer = line ? `${line} ${word}` : word;
    if (line && row < lines - 1 && ctx.measureText(longer).width > box.width) {
      ctx.fillText(line, box.x, box.y + (row + 0.5) * (box.height / lines), box.width);
      line = word;
      row++;
    } else line = longer;
  }
  ctx.fillText(line, box.x, box.y + (row + 0.5) * (box.height / lines), box.width);
  ctx.textBaseline = "top";
}

/** The hex wireframe inside a picture, drawn only where the lens can see. */
function mesh(ctx: CanvasRenderingContext2D, r: DOMRect, x: number, y: number, reach: number) {
  const size = 13;
  const tall = Math.sqrt(3) * size;
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.width, r.height);
  ctx.clip();
  ctx.beginPath();
  const first = Math.floor((x - reach - r.x) / (size * 1.5));
  for (let col = first; r.x + col * size * 1.5 < x + reach + size; col++) {
    const cx = r.x + col * size * 1.5;
    const shift = r.y + (col & 1 ? tall / 2 : 0);
    for (let row = Math.floor((y - reach - shift) / tall); shift + row * tall < y + reach + tall; row++) {
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * TAU;
        const px = cx + Math.cos(a) * size;
        const py = shift + row * tall + Math.sin(a) * size;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
    }
  }
  ctx.stroke();
  ctx.restore();
}

const XRAY =
  "header, nav, section, footer, h1, h2, h3, h4, p, a, button, img, canvas, svg, input, textarea, label, li, span, .surfaceCard, .tiles";

/**
 * A lens that shows the page's HTML underneath it. The caller sets its size,
 * which lets it open and close.
 */
export function createXray() {
  let elements: Element[] = [];
  let listedAt = -Infinity;

  return (ctx: CanvasRenderingContext2D, s: Scene, radius: number) => {
    if (s.now - listedAt > 600) {
      listedAt = s.now;
      elements = [...document.querySelectorAll(XRAY)].filter(
        (el) =>
          !el.closest("[data-cursor-layer], .intro") &&
          // The portrait is drawn as one thing, without its oversized canvas.
          !el.parentElement?.closest(".tiles") &&
          !(el.tagName === "SPAN" && (el.childElementCount || !el.textContent?.trim())) &&
          el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      );
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius, 0, TAU);
    ctx.clip();
    ctx.shadowBlur = 0;
    ctx.fillStyle = s.dark ? "rgba(3, 18, 16, 0.95)" : "rgba(240, 250, 247, 0.96)";
    ctx.fillRect(s.x - radius, s.y - radius, radius * 2, radius * 2);

    // Blueprint grid, fixed to the page so it moves as you scroll.
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = s.teal;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor((s.x - radius) / 18) * 18; x < s.x + radius; x += 18) {
      ctx.moveTo(x, s.y - radius);
      ctx.lineTo(x, s.y + radius);
    }
    const drift = -(window.scrollY % 18);
    for (let y = Math.floor((s.y - radius) / 18) * 18 + drift; y < s.y + radius; y += 18) {
      ctx.moveTo(s.x - radius, y);
      ctx.lineTo(s.x + radius, y);
    }
    ctx.stroke();

    ctx.font = `600 10px ${MONO}`;
    ctx.textBaseline = "top";
    for (const el of elements) {
      const r = el.getBoundingClientRect();
      if (
        r.width < 8 || r.height < 8 ||
        r.right < s.x - radius || r.left > s.x + radius ||
        r.bottom < s.y - radius || r.top > s.y + radius
      ) continue;
      const tag = el.tagName.toLowerCase();
      const clickable = /^(a|button|input|textarea|label)$/.test(tag);
      const portrait = el.classList.contains("tiles");
      const media = /^(img|canvas|svg)$/.test(tag) || portrait;
      const block = !portrait && /^(header|nav|section|footer|div)$/.test(tag);
      const colour = clickable ? s.coral : s.teal;

      ctx.globalAlpha = block ? 0.55 : 0.95;
      ctx.strokeStyle = ctx.fillStyle = colour;
      ctx.setLineDash(block ? [6, 4] : []);
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.width, r.height);
      ctx.setLineDash([]);
      if (media && r.width > 120) {
        ctx.globalAlpha = 0.6;
        mesh(ctx, r, s.x, s.y, radius);
      } else if (media) {
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.right, r.bottom);
        ctx.moveTo(r.right, r.y);
        ctx.lineTo(r.x, r.bottom);
        ctx.stroke();
      }
      // Words show up as the source would have them.
      const words = /^(h[1-4]|p|span|a|button|li)$/.test(tag) && !el.childElementCount;
      if (words) {
        const size = Math.max(10, Math.min(parseFloat(getComputedStyle(el).fontSize), 40));
        ctx.globalAlpha = 0.75;
        ctx.font = `600 ${size}px ${MONO}`;
        const leading = parseFloat(getComputedStyle(el).lineHeight) || size * 1.4;
        wrapText(ctx, el.textContent!.trim(), r, leading);
        ctx.font = `600 10px ${MONO}`;
      }
      ctx.globalAlpha = 1;
      ctx.fillText(portrait ? "<canvas> 397 hex tiles" : `<${tag}>`, r.x + 3, r.y - (words ? 11 : -3));
    }
    ctx.restore();

    // The rim, its ticks and a sweep.
    ctx.shadowBlur = 16;
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ctx.shadowColor = s.teal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 9]);
    ctx.lineDashOffset = -s.now / 40;
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius + 7, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = ctx.shadowColor = s.coral;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius + 7, s.now / 500, s.now / 500 + 0.8);
    ctx.stroke();

    const under = document.elementFromPoint(s.x, s.y);
    if (under) {
      const r = under.getBoundingClientRect();
      const text = `<${under.tagName.toLowerCase()}> ${Math.round(r.width)}×${Math.round(r.height)}`;
      ctx.font = `700 11px ${MONO}`;
      ctx.textBaseline = "middle";
      const w = ctx.measureText(text).width + 16;
      const y = s.y + radius + 16;
      ctx.shadowBlur = 0;
      ctx.fillStyle = s.teal;
      ctx.beginPath();
      ctx.roundRect(s.x - w / 2, y, w, 20, 10);
      ctx.fill();
      ctx.fillStyle = s.dark ? "#041311" : "#ffffff";
      ctx.fillText(text, s.x - w / 2 + 8, y + 10.5);
    }
    dot(ctx, s);
  };
}
