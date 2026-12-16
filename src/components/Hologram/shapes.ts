// The point clouds the hologram morphs between. Every shape returns the same
// number of points, in a space where the shape roughly fills -1..1 (y points
// down, positive z is further from the viewer).

export type Point = {
  x: number;
  y: number;
  z: number;
  /** 0 = teal, 1 = mint, 2 = coral. */
  color: number;
  /** Starting angle, for points that circle the shape instead of resting. */
  orbit?: number;
};

export type Shape = {
  name: string;
  detail: string;
  /** Solid shapes spin all the way round; flat ones only sway. */
  spins: boolean;
  build: (count: number) => Point[];
};

const TAU = Math.PI * 2;

/** A point on the tilted ring that circles the globe. */
export function orbitPoint(angle: number) {
  const x = Math.cos(angle) * 1.04;
  return { x, y: x * 0.34, z: Math.sin(angle) * 1.04 };
}

// Shuffled so that morphing sends each particle somewhere unrelated, which
// reads as a swarm rather than a slide.
function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/* ---------- Shapes traced from 2D drawings ---------- */

const SIZE = 200;
// Pure channels, so each sampled pixel tells us which color it was drawn in.
const TEAL = "#ff0000";
const MINT = "#00ff00";
const CORAL = "#0000ff";

type Layer = {
  /** Distance from the middle: negative floats toward the viewer. */
  z: number;
  /** How thick the extrusion is. */
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
};

function trace(count: number, span: number, layers: Layer[]): Point[] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const pixels: { x: number; y: number; color: number; layer: Layer }[] = [];

  for (const layer of layers) {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    layer.draw(ctx);
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      pixels.push({
        x: (i / 4) % SIZE,
        y: Math.floor(i / 4 / SIZE),
        color: r >= g && r >= b ? 0 : g >= b ? 1 : 2,
        layer,
      });
    }
  }

  // Even strides through the pixels keep the coverage uniform.
  const stride = pixels.length / count;
  return shuffle(
    Array.from({ length: count }, (_, i) => {
      const { x, y, color, layer } = pixels[Math.floor(i * stride)];
      // Mostly on the front and back faces, so the edges stay crisp.
      const face = Math.random();
      const dz =
        face < 0.62 ? -0.5 : face < 0.86 ? 0.5 : Math.random() - 0.5;
      return {
        x: (x + Math.random() - SIZE / 2) / span,
        y: (y + Math.random() - SIZE / 2) / span,
        z: layer.z + dz * layer.depth,
        color,
      };
    }),
  );
}

function stroke(
  ctx: CanvasRenderingContext2D,
  color: string,
  width: number,
  path: string,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
}

function fill(ctx: CanvasRenderingContext2D, color: string, path: string) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}

const box = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}h${w}v${h}h${-w}z`;
const dot = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

// The same paths as the navbar logo (see Logo.tsx).
const monogram = (count: number) =>
  trace(count, 66, [
    {
      z: 0,
      depth: 0.14,
      draw: (ctx) =>
        stroke(
          ctx,
          TEAL,
          7,
          "M76 46C60 46 54 54 54 68V88C54 96 50 100 42 100C50 100 54 104 54 112V132C54 146 60 154 76 154M124 46C140 46 146 54 146 68V88C146 96 150 100 158 100C150 100 146 104 146 112V132C146 146 140 154 124 154",
        ),
    },
    {
      z: -0.1,
      depth: 0.1,
      draw: (ctx) =>
        stroke(
          ctx,
          CORAL,
          7,
          "M76 76H100M88 76V124M112 76V124M136 76L112 100L136 124",
        ),
    },
  ]);

// A browser window, with its content lifted off the frame.
const browser = (count: number) =>
  trace(count, 86, [
    {
      z: 0.14,
      depth: 0.08,
      draw: (ctx) => {
        stroke(ctx, TEAL, 3.5, box(14, 36, 172, 128));
        stroke(ctx, TEAL, 2.5, "M14 60H186");
        fill(ctx, CORAL, dot(27, 48, 4));
        fill(ctx, MINT, dot(40, 48, 4));
        fill(ctx, TEAL, dot(53, 48, 4));
        stroke(ctx, MINT, 2, box(70, 43, 100, 10));
      },
    },
    {
      z: -0.08,
      depth: 0.06,
      draw: (ctx) => {
        fill(ctx, MINT, box(28, 73, 74, 9));
        fill(ctx, TEAL, box(28, 88, 62, 4));
        fill(ctx, TEAL, box(28, 97, 50, 4));
        stroke(ctx, TEAL, 2.5, box(118, 72, 54, 46));
        stroke(ctx, MINT, 2.5, "M122 114L137 94L148 107L155 99L168 114");
        fill(ctx, CORAL, dot(157, 83, 5));
        stroke(ctx, TEAL, 2.5, box(28, 130, 42, 22));
        stroke(ctx, TEAL, 2.5, box(79, 130, 42, 22));
        stroke(ctx, TEAL, 2.5, box(130, 130, 42, 22));
      },
    },
    {
      z: -0.3,
      depth: 0.04,
      draw: (ctx) => fill(ctx, CORAL, box(28, 108, 38, 13)),
    },
  ]);

// </>
const code = (count: number) =>
  trace(count, 80, [
    {
      z: 0,
      depth: 0.24,
      draw: (ctx) =>
        stroke(ctx, TEAL, 11, "M66 62L28 100L66 138M134 62L172 100L134 138"),
    },
    {
      z: -0.1,
      depth: 0.18,
      draw: (ctx) => stroke(ctx, CORAL, 11, "M115 50L85 150"),
    },
  ]);

/* ---------- Shapes built directly in 3D ---------- */

// Three stacked discs.
function database(count: number): Point[] {
  const radius = 0.68;
  const height = 0.34;
  return shuffle(
    Array.from({ length: count }, (_, i) => {
      const middle = ((i % 3) - 1) * 0.5;
      const part = Math.random();
      let angle = Math.random() * TAU;
      let r = radius;
      let y = middle - height / 2;
      let color = 0;

      if (part < 0.32) {
        // top rim: already set
      } else if (part < 0.56) {
        y = middle + height / 2;
      } else if (part < 0.72) {
        r = radius * (Math.random() < 0.6 ? 0.66 : 0.33);
        color = 1;
      } else if (part < 0.93) {
        angle = (Math.floor(Math.random() * 18) / 18) * TAU;
        y = middle + (Math.random() - 0.5) * height;
        color = 1;
      } else {
        // Three status lights on the side of each disc.
        angle =
          Math.PI * 1.35 +
          Math.floor(Math.random() * 3) * 0.17 +
          Math.random() * 0.06;
        y = middle + (Math.random() - 0.5) * 0.07;
        color = 2;
      }

      return { x: Math.cos(angle) * r, y, z: Math.sin(angle) * r, color };
    }),
  );
}

// A wireframe globe with a few lit cities and a ring going round it.
function globe(count: number): Point[] {
  const radius = 0.76;
  const onSphere = (lat: number, lon: number, color: number): Point => ({
    x: Math.cos(lat) * Math.cos(lon) * radius,
    y: -Math.sin(lat) * radius,
    z: Math.cos(lat) * Math.sin(lon) * radius,
    color,
  });
  const cities = [
    [0.44, 1.17], [0.9, 0], [0.71, -1.3], [0.62, 2.43], [-0.41, -0.81],
    [-0.59, 2.64], [0.02, 1.81], [0.45, -2.13], [-0.45, 0.32],
  ];
  const jitter = () => (Math.random() - 0.5) * 0.11;

  return shuffle(
    Array.from({ length: count }, () => {
      const part = Math.random();
      if (part < 0.3) {
        const lat = ((Math.floor(Math.random() * 5) - 2) * Math.PI) / 6;
        return onSphere(lat, Math.random() * TAU, 0);
      }
      if (part < 0.64) {
        const lon = (Math.floor(Math.random() * 12) * Math.PI) / 6;
        return onSphere((Math.random() - 0.5) * Math.PI, lon, 0);
      }
      if (part < 0.8) {
        const [lat, lon] = cities[Math.floor(Math.random() * cities.length)];
        return onSphere(lat + jitter(), lon + jitter(), 2);
      }
      const orbit = Math.random() * TAU;
      return { ...orbitPoint(orbit), color: Math.random() < 0.7 ? 1 : 2, orbit };
    }),
  );
}

export const SHAPES: Shape[] = [
  {
    name: "Full stack",
    detail: "front to back",
    spins: false,
    build: monogram,
  },
  {
    name: "Interface",
    detail: "React · Next.js",
    spins: false,
    build: browser,
  },
  { name: "API", detail: "Node.js · Express", spins: false, build: code },
  {
    name: "Database",
    detail: "PostgreSQL · Firebase",
    spins: true,
    build: database,
  },
  { name: "Live", detail: "shipped to the web", spins: true, build: globe },
];
