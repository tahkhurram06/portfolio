/**
 * The geometry, shaders and textures behind HeroTiles. Positions are in
 * "portrait units": the square the portrait sits in runs from -1 to 1.
 */

/** Rings of tiles round the middle one. */
const RINGS = 11;
/** Corner radius of one tile, so the whole cluster nearly fills the square. */
export const TILE = 1.96 / (Math.sqrt(3) * (2 * RINGS + 1));
const SHARDS = 26;
/** Floats per vertex: centre, corner, two random numbers, kind. */
export const STRIDE = 7;

/**
 * The part of the 3024x4032 photo the tiles show, as fractions of its width
 * and height: a square around the head and shoulders.
 */
export const CROP = [1124 / 3024, 853 / 4032, 1900 / 3024, 1900 / 4032];

/**
 * Six triangles per hexagon. The cluster of flat-topped tiles is itself a
 * pointy-topped hexagon; loose shards follow it in the same buffer.
 */
export function buildTiles() {
  const data: number[] = [];
  let tiles = 0;

  const add = (x: number, y: number, kind: number) => {
    const a = Math.random();
    const b = Math.random();
    for (let k = 0; k < 6; k++) {
      const from = (k / 6) * Math.PI * 2;
      const to = ((k + 1) / 6) * Math.PI * 2;
      for (const [cx, cy] of [
        [0, 0],
        [Math.cos(from), Math.sin(from)],
        [Math.cos(to), Math.sin(to)],
      ]) {
        data.push(x, y, cx, cy, a, b, kind);
      }
    }
  };

  for (let q = -RINGS; q <= RINGS; q++) {
    const last = Math.min(RINGS, RINGS - q);
    for (let r = Math.max(-RINGS, -RINGS - q); r <= last; r++) {
      const rim = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === RINGS;
      add(TILE * 1.5 * q, TILE * Math.sqrt(3) * (r + q / 2), rim ? 0.25 : 0);
      tiles++;
    }
  }
  for (let i = 0; i < SHARDS; i++) add(0, 0, 1);

  return {
    data: new Float32Array(data),
    tileVertices: tiles * 18,
    shardVertices: SHARDS * 18,
  };
}

/** The back of the tiles: the {TK} mark, as in Logo.tsx, in the theme. */
export function drawLogo(dark: boolean, teal: string, coral: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = dark ? "#041311" : "#e9f8f4";
  ctx.fillRect(0, 0, 512, 512);
  const glow = ctx.createRadialGradient(256, 256, 0, 256, 256, 300);
  glow.addColorStop(0, dark ? "rgba(45, 212, 191, 0.3)" : "#ffffff");
  glow.addColorStop(1, dark ? "rgba(45, 212, 191, 0)" : "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  const scale = 2.9;
  ctx.translate(256 - 100 * scale, 256 - 100 * scale);
  ctx.scale(scale, scale);
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const stroke = (color: string, path: string) => {
    ctx.strokeStyle = ctx.shadowColor = color;
    // A neon glow only reads on a dark ground.
    ctx.shadowBlur = dark ? 24 : 8;
    ctx.stroke(new Path2D(path));
  };
  stroke(
    teal,
    "M76 46C60 46 54 54 54 68V88C54 96 50 100 42 100C50 100 54 104 54 112V132C54 146 60 154 76 154" +
      "M124 46C140 46 146 54 146 68V88C146 96 150 100 158 100C150 100 146 104 146 112V132C146 146 140 154 124 154",
  );
  stroke(coral, "M76 76H100M88 76V124M112 76V124M136 76L112 100L136 124");

  return canvas;
}

export const VERTEX = `
attribute vec2 aCenter;
attribute vec2 aLocal;
attribute vec2 aSeed;
attribute float aKind;

uniform float uTime;    // seconds running
uniform float uIn;      // seconds since the tiles started arriving
uniform float uCycle;   // seconds into the flip cycle
uniform float uTile;
uniform float uScale;   // the canvas is bigger than the portrait
uniform vec3 uPointer;  // x, y, strength
uniform vec3 uShock;    // x, y, seconds since the tap
uniform vec2 uTilt;
uniform vec4 uCrop;

varying vec2 vLocal;
varying vec2 vFront;
varying vec2 vBack;
varying float vFace;
varying float vGlow;
varying float vAlpha;
varying float vKind;
varying float vHue;
varying float vShade;

const float PI = 3.14159265;
const float CAMERA = 3.6;

vec3 turnY(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
}
vec3 turnX(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}
float ease(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

void main() {
  vec2 corner = aLocal * uTile * 0.978;
  vec3 pos;
  float angle = 0.0;
  float glow = 0.0;
  float alpha = 1.0;

  if (aKind < 0.5) {
    // Arrive in a vortex, spinning.
    float t = clamp((uIn - aSeed.x * 0.7 - length(aCenter) * 0.7) / 1.3, 0.0, 1.0);
    float away = pow(1.0 - t, 3.0);
    float swirl = away * 3.2;
    vec2 spun = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * aCenter;
    pos = vec3(spun * (1.0 + away * 1.7), away * (aSeed.y * 2.6 - 1.5));
    angle = away * (7.0 + aSeed.y * 6.0);
    alpha = smoothstep(0.0, 0.3, t);
    glow = away * 1.6;

    pos.z += sin(uTime * 1.7 - length(aCenter) * 6.0) * 0.012;

    // Rise towards the pointer.
    vec2 off = aCenter - uPointer.xy;
    float near = uPointer.z * exp(-dot(off, off) * 15.0);
    pos.z += near * 0.38;
    pos.xy += off * near * 0.2;
    angle += off.x * near * 2.4;
    glow = max(glow, near * 1.1);

    // A tap sends a ring of force out, flipping tiles as it passes.
    vec2 from = aCenter - uShock.xy + 0.0001;
    float gap = (length(from) - uShock.z * 1.7) * 4.2;
    float ring = exp(-gap * gap) * max(0.0, 1.0 - uShock.z * 0.5);
    pos.z += ring * 0.62;
    pos.xy += normalize(from) * ring * 0.17;
    angle += ring * PI;
    glow = max(glow, ring * 1.4);

    // Now and then, flip to the logo and back in a diagonal sweep.
    float delay = (aCenter.x - aCenter.y + 2.0) * 0.42 + aSeed.x * 0.12;
    float over = ease((uCycle - 5.0 - delay) / 0.7);
    float back = ease((uCycle - 8.8 - delay) / 0.7);
    float turning = sin(PI * over) + sin(PI * back);
    angle += PI * (over + back);
    pos.z += turning * 0.17;
    glow = max(glow, turning);

    // A light running round the rim.
    if (aKind > 0.1) {
      float lap = sin(atan(aCenter.y, aCenter.x) * 2.0 - uTime * 2.6);
      glow = max(glow, 0.3 + 0.7 * smoothstep(0.55, 1.0, lap));
    }
  } else {
    // Loose shards circling in depth.
    float way = aSeed.y > 0.5 ? 1.0 : -1.0;
    float a = aSeed.x * 6.2831 + uTime * way * (0.14 + aSeed.y * 0.2);
    float radius = 1.04 + aSeed.y * 0.22;
    float height = (fract(aSeed.x * 7.3) - 0.5) * 1.6;
    pos = vec3(cos(a) * radius, height + sin(uTime * 0.8 + aSeed.y * 9.0) * 0.06, sin(a) * 0.8);
    angle = uTime * way * (0.5 + aSeed.x);
    corner = aLocal * uTile * (0.6 + fract(aSeed.y * 5.7) * 1.3);
    alpha = smoothstep(1.0, 2.5, uIn) * (0.5 + 0.35 * sin(uTime * 1.6 + aSeed.x * 20.0));
    glow = 1.0;
  }

  vec3 world = pos + turnY(vec3(corner, 0.0), angle);
  world = turnX(turnY(world, uTilt.x), uTilt.y);
  float depth = CAMERA - world.z;
  gl_Position = vec4(world.xy * CAMERA * uScale, -world.z * 0.25 * depth, depth);

  vec2 front = aCenter + corner;
  // Turned over, a tile is mirrored, so sample it mirrored too.
  vec2 behind = aCenter + vec2(-corner.x, corner.y);
  vFront = uCrop.xy + vec2(front.x * 0.5 + 0.5, 0.5 - front.y * 0.5) * uCrop.zw;
  vBack = vec2(behind.x * 0.5 + 0.5, 0.5 - behind.y * 0.5);
  vLocal = aLocal;
  vFace = cos(angle);
  vGlow = glow;
  vAlpha = alpha;
  vKind = aKind;
  vHue = aSeed.y;
  // How far this is from the figure in the photo: head down to chest.
  vShade = smoothstep(0.28, 0.78, length(vec2(front.x, max(front.y - 0.3, 0.0))));
}
`;

export const FRAGMENT = `
precision mediump float;

uniform sampler2D uPhoto;
uniform sampler2D uLogo;
uniform vec3 uTeal;
uniform vec3 uCoral;
uniform float uDim;     // how far to sink the background, 0 to 1

varying vec2 vLocal;
varying vec2 vFront;
varying vec2 vBack;
varying float vFace;
varying float vGlow;
varying float vAlpha;
varying float vKind;
varying float vHue;
varying float vShade;

void main() {
  if (vAlpha < 0.01) discard;
  vec2 p = abs(vLocal);
  float edge = max(p.y / 0.866, p.x + p.y * 0.577);
  vec3 neon = vHue > 0.84 ? uCoral : uTeal;

  if (vKind > 0.5) {
    float a = (smoothstep(0.66, 0.9, edge) * 0.95 + 0.1) * vAlpha;
    gl_FragColor = vec4(neon * a, a);
    return;
  }

  vec3 color = vFace >= 0.0 ? texture2D(uPhoto, vFront).rgb : texture2D(uLogo, vBack).rgb;
  if (vFace >= 0.0) {
    color = mix(color, color * vec3(0.22, 0.42, 0.4), vShade * uDim);
  }
  color *= 0.45 + 0.55 * abs(vFace);
  float rim = smoothstep(0.74, 0.96, edge);
  color = mix(color, neon, rim * clamp(0.07 + vGlow, 0.0, 1.0));
  color += neon * vGlow * 0.12;
  gl_FragColor = vec4(color * vAlpha, vAlpha);
}
`;
