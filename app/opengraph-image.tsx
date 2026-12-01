import { ImageResponse } from "next/og";
import { SEASON_LABEL, SITE_NAME } from "@/lib/constants";

export const alt = `${SITE_NAME}: live scores, table, player and club stats`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BARS = [
  { h: 120, c: "#04f5ff" },
  { h: 190, c: "#00ff85" },
  { h: 150, c: "#ffd300" },
  { h: 270, c: "#e90052" },
  { h: 220, c: "#04f5ff" },
  { h: 330, c: "#00ff85" },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "space-between",
          padding: 72,
          color: "#ffffff",
          background: "linear-gradient(135deg, #0d0612 0%, #37003c 55%, #6a0f52 100%)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 680 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 700, color: "#00ff85", letterSpacing: 3 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#00ff85" }} />
            <div style={{ display: "flex" }}>{`SEASON ${SEASON_LABEL}`}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>Premier League</div>
            <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, color: "#e90052" }}>Dashboard</div>
            <div style={{ marginTop: 28, fontSize: 30, lineHeight: 1.35, color: "rgba(255,255,255,0.78)" }}>
              Live scores, the table race, player and club stats, rivalries and every stadium from above.
            </div>
          </div>
          <div style={{ fontSize: 22, color: "rgba(255,255,255,0.55)" }}>Unofficial fan project</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
          {BARS.map((b, i) => (
            <div key={i} style={{ width: 44, height: b.h, borderRadius: 10, background: b.c, opacity: 0.92 }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
