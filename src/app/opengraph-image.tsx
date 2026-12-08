import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Spices Cafe Rehman Garh · Pizza, Burgers, Shawarma & Deals · Dine-in, Take Away & Delivery";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Social share image (WhatsApp / Facebook link previews): the cafe's logo on cream.
// Built once at build time from public/brand/spices-cafe-logo.png (753 × 386).
export default async function OgImage() {
  const logo = await readFile(join(process.cwd(), "public/brand/spices-cafe-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(110% 90% at 50% 0%, #ffffff, #faf7f2 55%, #f1e8da)",
          color: "#1c1917",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
        <img src={logoSrc} width={664} height={340} alt="" />
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700, marginTop: 28, color: "#9b1b22" }}>
          Pizza · Burgers · Shawarma · Wings · Deals
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 22,
            padding: "12px 28px",
            borderRadius: 999,
            background: "#1c1917",
            color: "#faf7f2",
            fontSize: 28,
          }}
        >
          Rehman Garh · Dine-in · Take Away · Delivery
        </div>
      </div>
    ),
    { ...size },
  );
}
