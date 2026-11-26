import { ImageResponse } from "next/og";
import { ICON_PATHS } from "@/components/icon-paths";

export const alt = "Spices Cafe · Premium Dining Experience · Dine-in, Take Away & Delivery";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Social share image (WhatsApp / Facebook link previews).
export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "radial-gradient(120% 90% at 15% 10%, #3a1414, #111317 60%), #111317",
          color: "#f9fafb",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg viewBox="0 -960 960 960" width={120} height={120} fill="#ff544e">
            <path d={ICON_PATHS.local_fire_department.f ?? ICON_PATHS.local_fire_department.o} />
          </svg>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 800, letterSpacing: -3 }}>
            Spices&nbsp;<span style={{ color: "#ff544e" }}>Cafe</span>
          </div>
        </div>
        <div style={{ fontSize: 44, color: "#f59e0b", marginTop: 24 }}>Premium Dining Experience</div>
        <div style={{ fontSize: 34, color: "#9ca3af", marginTop: 16 }}>
          Burgers · Pizzas · Shawarma · Wings · Deals
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 48,
            padding: "14px 28px",
            borderRadius: 999,
            background: "rgba(16,185,129,0.15)",
            color: "#00d084",
            fontSize: 30,
            alignSelf: "flex-start",
          }}
        >
          Dine-in · Take Away · Delivery · Order online
        </div>
      </div>
    ),
    { ...size },
  );
}
