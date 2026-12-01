import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: 16,
          paddingBottom: 38,
          background: "linear-gradient(135deg, #5a0a63, #37003c)",
        }}
      >
        <div style={{ width: 24, height: 40, borderRadius: 6, background: "#04f5ff" }} />
        <div style={{ width: 24, height: 68, borderRadius: 6, background: "#00ff85" }} />
        <div style={{ width: 24, height: 102, borderRadius: 6, background: "#e90052" }} />
      </div>
    ),
    size,
  );
}
