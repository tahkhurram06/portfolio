import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The preview card shown when the site is shared (LinkedIn, WhatsApp, X...).
// Next adds the og:image and twitter:image tags for it automatically.
export const alt = "Taha Khurram — Full Stack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const photo = await readFile(
    join(process.cwd(), "public/hero-img.jpg"),
    "base64",
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 90px",
          backgroundColor: "#030807",
          color: "#effaf7",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, color: "#2dd4bf" }}>Taha Khurram</div>
          <div style={{ fontSize: 42, color: "#ff7a50", marginTop: 16 }}>
            Full Stack Developer
          </div>
          <div style={{ fontSize: 30, color: "#9fb0ab", marginTop: 36 }}>
            React · Next.js · Node.js · PostgreSQL
          </div>
          <div style={{ fontSize: 26, color: "#9fb0ab", marginTop: 14 }}>
            taha-khurram.vercel.app
          </div>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/jpeg;base64,${photo}`}
          alt=""
          width={360}
          height={360}
          style={{
            objectFit: "cover",
            borderRadius: 180,
            border: "6px solid #2dd4bf",
          }}
        />
      </div>
    ),
    size,
  );
}
