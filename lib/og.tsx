import { ImageResponse } from "next/og";
import { SEASON_LABEL, SITE_NAME, USER_AGENT } from "@/lib/constants";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

export type OgStat = { label: string; value: string };

/**
 * Remote art is inlined as a data URI so a slow or missing CDN image cannot fail the whole card:
 * on any error the card simply renders without it.
 */
export async function inlineImage(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpeg)/.test(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 1_500_000) return null;
    return `data:${type.split(";")[0]};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

type CardProps = {
  eyebrow: string;
  title: string;
  subtitle?: string;
  /** Club colour used for the background wash. */
  accent?: string;
  stats?: OgStat[];
  /** Data URI from `inlineImage`. */
  image?: string | null;
  /** "badge" sits centred on the right; "photo" is a cut-out anchored to the bottom edge. */
  imageKind?: "badge" | "photo";
  /** Small badge shown beside the eyebrow (player cards). */
  crest?: string | null;
};

/** Share card for an entity page: same layout as the site-wide card, tinted with the club's colour. */
export function entityCard({ eyebrow, title, subtitle, accent = "#37003c", stats = [], image, imageKind = "badge", crest }: CardProps) {
  const titleSize = title.length > 22 ? 60 : title.length > 12 ? 72 : 92;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: "#ffffff", background: "#0d0612" }}>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "flex",
            background: `linear-gradient(120deg, #0d0612 0%, #1b0a24 42%, ${accent} 135%)`,
          }}
        />
        {image && imageKind === "photo" ? (
          <img src={image} alt="" width={500} height={500} style={{ position: "absolute", right: 40, bottom: 0 }} />
        ) : null}
        {image && imageKind === "badge" ? (
          <div style={{ position: "absolute", right: 90, top: 135, width: 360, height: 360, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <img src={image} alt="" width={360} height={360} style={{ objectFit: "contain" }} />
          </div>
        ) : null}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: 720, padding: 72 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, fontWeight: 700, color: "#00ff85", letterSpacing: 3 }}>
            {crest ? <img src={crest} alt="" width={44} height={44} style={{ objectFit: "contain" }} /> : <div style={{ width: 14, height: 14, borderRadius: 7, background: "#00ff85" }} />}
            <div style={{ display: "flex" }}>{eyebrow.toUpperCase()}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2 }}>{title}</div>
            {subtitle ? <div style={{ display: "flex", marginTop: 16, fontSize: 30, color: "rgba(255,255,255,0.78)" }}>{subtitle}</div> : null}
            {stats.length ? (
              <div style={{ display: "flex", gap: 14, marginTop: 34 }}>
                {stats.slice(0, 4).map((s) => (
                  <div
                    key={s.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      padding: "14px 22px",
                      borderRadius: 16,
                      background: "rgba(13,6,18,0.62)",
                      border: "1px solid rgba(255,255,255,0.16)",
                    }}
                  >
                    <div style={{ display: "flex", fontSize: 44, fontWeight: 800, lineHeight: 1.1 }}>{s.value}</div>
                    <div style={{ display: "flex", fontSize: 18, fontWeight: 700, letterSpacing: 2, color: "rgba(255,255,255,0.62)" }}>{s.label.toUpperCase()}</div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "rgba(255,255,255,0.55)" }}>{`${SITE_NAME} · ${SEASON_LABEL} · Unofficial`}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
