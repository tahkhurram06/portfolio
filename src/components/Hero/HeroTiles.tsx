"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import HeroImg from "../../../public/hero-img.jpg";
import {
  buildTiles,
  CROP,
  drawLogo,
  FRAGMENT,
  STRIDE,
  TILE,
  VERTEX,
} from "./tiles";

/** The canvas reaches this far past the portrait, so tiles have room. */
const BLEED = 1.4;
/** Seconds in one round of photo, logo and back again. */
const CYCLE_S = 13;

function compile(gl: WebGLRenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "shader failed");
  }
  return program;
}

function upload(
  gl: WebGLRenderingContext,
  handle: WebGLTexture,
  source: TexImageSource,
) {
  gl.bindTexture(gl.TEXTURE_2D, handle);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  // The photo isn't a power of two in size, so no wrapping or mipmaps.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
}

function cssVar(name: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}

/** True while the welcome intro still covers the page. */
function introShowing() {
  const intro = document.querySelector(".intro");
  return !!intro && getComputedStyle(intro).display !== "none";
}

/**
 * The hero photo, built from hexagon tiles in 3D. They swirl in to assemble
 * it, rise under the pointer, burst when tapped, and now and then flip over
 * to show the logo.
 */
export default function HeroTiles() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const photo = root?.querySelector("img");
    if (!root || !canvas || !photo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup = () => {};
    const giveUp = () => {
      root.removeAttribute("data-ready");
      root.setAttribute("data-plain", "");
    };

    const start = async () => {
      await photo.decode();
      if (cancelled) return;
      const gl = canvas.getContext("webgl");
      if (!gl) return giveUp();

      const program = compile(gl);
      gl.useProgram(program);
      const { data, tileVertices, shardVertices } = buildTiles();
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [name, size, offset] of [
        ["aCenter", 2, 0],
        ["aLocal", 2, 2],
        ["aSeed", 2, 4],
        ["aKind", 1, 6],
      ] as const) {
        const at = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
      }

      const uniform = (name: string) => gl.getUniformLocation(program, name);
      const u = {
        time: uniform("uTime"),
        in: uniform("uIn"),
        cycle: uniform("uCycle"),
        pointer: uniform("uPointer"),
        shock: uniform("uShock"),
        tilt: uniform("uTilt"),
        teal: uniform("uTeal"),
        coral: uniform("uCoral"),
        dim: uniform("uDim"),
      };
      gl.uniform1f(uniform("uTile"), TILE);
      gl.uniform1f(uniform("uScale"), 1 / BLEED);
      gl.uniform4fv(uniform("uCrop"), CROP);

      gl.activeTexture(gl.TEXTURE0);
      const front = gl.createTexture()!;
      upload(gl, front, photo);
      gl.uniform1i(uniform("uPhoto"), 0);
      gl.activeTexture(gl.TEXTURE1);
      // Filled in by readTheme, and again whenever the theme changes.
      const back = gl.createTexture()!;
      gl.uniform1i(uniform("uLogo"), 1);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      const readTheme = () => {
        const teal = cssVar("--accent");
        const coral = cssVar("--accent-2");
        gl.uniform3fv(u.teal, rgb(teal));
        gl.uniform3fv(u.coral, rgb(coral));
        // A dark page can take a moodier photo than a light one.
        const dark = document.documentElement.classList.contains("dark");
        gl.uniform1f(u.dim, dark ? 0.85 : 0.2);
        gl.activeTexture(gl.TEXTURE1);
        upload(gl, back, drawLogo(dark, teal, coral));
      };
      readTheme();

      let frame = 0;
      let last = 0;
      let time = 0;
      let arriving = 0;
      let cycle = 0;
      let started = false;
      const pointer = { x: 0, y: 0, inside: false };
      // Where the tiles think the pointer is: it trails the real one.
      const hover = { x: 0, y: 0, strength: 0 };
      const tilt = { x: 0, y: 0 };
      const shock = { x: 0, y: 0, age: 99 };

      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        const dt = last ? Math.max(0, Math.min((now - last) / 1000, 0.05)) : 0;
        last = now;
        started ||= !introShowing();
        time += dt;
        shock.age += dt;
        if (started) {
          arriving += dt;
          cycle = (cycle + dt) % CYCLE_S;
        }

        const follow = Math.min(1, dt * 12);
        hover.x += (pointer.x - hover.x) * follow;
        hover.y += (pointer.y - hover.y) * follow;
        hover.strength += ((pointer.inside ? 1 : 0) - hover.strength) * follow;
        // Lean towards the pointer, or sway gently without one.
        const leanX = pointer.inside ? pointer.x * 0.42 : Math.sin(time * 0.6) * 0.24;
        const leanY = pointer.inside ? pointer.y * -0.32 : Math.sin(time * 0.43) * 0.09;
        tilt.x += (leanX - tilt.x) * Math.min(1, dt * 5);
        tilt.y += (leanY - tilt.y) * Math.min(1, dt * 5);

        gl.uniform1f(u.time, time);
        gl.uniform1f(u.in, arriving);
        gl.uniform1f(u.cycle, cycle);
        gl.uniform3f(u.pointer, hover.x, hover.y, hover.strength);
        gl.uniform3f(u.shock, shock.x, shock.y, shock.age);
        gl.uniform2f(u.tilt, tilt.x, tilt.y);

        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, tileVertices);
        // Shards are see-through: hidden behind tiles, but never hiding.
        gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES, tileVertices, shardVertices);
      };

      const run = () => {
        if (!frame) frame = requestAnimationFrame(tick);
      };
      const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      };

      const sized = new ResizeObserver(() => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = canvas.height = Math.round(canvas.clientWidth * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      });
      sized.observe(canvas);
      const seen = new IntersectionObserver(([entry]) =>
        entry.isIntersecting ? run() : stop(),
      );
      seen.observe(root);
      const themed = new MutationObserver(readTheme);
      themed.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });

      const locate = (e: MouseEvent) => {
        const box = root.getBoundingClientRect();
        return {
          x: ((e.clientX - box.left) / box.width) * 2 - 1,
          y: 1 - ((e.clientY - box.top) / box.height) * 2,
        };
      };
      const onMove = (e: PointerEvent) => {
        const at = locate(e);
        // Start from where the pointer came in, not from the middle.
        if (!pointer.inside) Object.assign(hover, at);
        Object.assign(pointer, at, { inside: true });
      };
      const onLeave = () => {
        pointer.inside = false;
      };
      const onClick = (e: MouseEvent) => {
        Object.assign(shock, locate(e), { age: 0 });
      };
      const onLost = (e: Event) => {
        e.preventDefault();
        stop();
        giveUp();
      };
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("pointercancel", onLeave);
      root.addEventListener("click", onClick);
      canvas.addEventListener("webglcontextlost", onLost);
      root.setAttribute("data-ready", "");

      cleanup = () => {
        stop();
        sized.disconnect();
        seen.disconnect();
        themed.disconnect();
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("pointercancel", onLeave);
        root.removeEventListener("click", onClick);
        canvas.removeEventListener("webglcontextlost", onLost);
        gl.deleteBuffer(buffer);
        gl.deleteTexture(front);
        gl.deleteTexture(back);
        gl.deleteProgram(program);
      };
    };

    start().catch(giveUp);
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="tiles relative aspect-square w-[min(300px,78vw)] cursor-pointer select-none min-[481px]:w-[min(420px,80vw)] [@media(max-height:500px)_and_(min-width:600px)]:w-[min(320px,68svh)]"
    >
      {/* The plain photo: what you get without motion or WebGL, framed to
          match the tiles. */}
      <div className="tiles__photo">
        <Image
          src={HeroImg}
          alt="Taha"
          width={600}
          height={800}
          priority
          style={{
            position: "absolute",
            left: "-59%",
            top: "-45%",
            width: "159%",
            maxWidth: "none",
            height: "auto",
          }}
        />
      </div>
      <canvas ref={canvasRef} className="tiles__canvas" aria-hidden="true" />

      <style>{`
        .tiles::before {
          content: "";
          position: absolute;
          inset: -8%;
          background: radial-gradient(closest-side, color-mix(in srgb, var(--accent) 24%, transparent), transparent);
          pointer-events: none;
        }
        .tiles__photo {
          position: absolute;
          inset: 0;
          overflow: hidden;
          clip-path: polygon(50% 1%, 93% 25.5%, 93% 74.5%, 50% 99%, 7% 74.5%, 7% 25.5%);
          opacity: 0;
          /* Show it anyway if the tiles never turn up. */
          animation: tilesPlainKf 0s linear 5s forwards;
        }
        @keyframes tilesPlainKf { to { opacity: 1; } }
        .tiles__canvas {
          position: absolute;
          left: -20%;
          top: -20%;
          width: 140%;
          height: 140%;
          max-width: none;
          pointer-events: none;
          visibility: hidden;
        }
        .tiles[data-ready] .tiles__canvas { visibility: visible; }
        .tiles[data-ready] .tiles__photo { animation: none; }
        .tiles[data-plain] .tiles__photo { animation: none; opacity: 1; }
        @media (scripting: none), (prefers-reduced-motion: reduce) {
          .tiles__photo { animation: none; opacity: 1; }
        }
      `}</style>
    </div>
  );
}
