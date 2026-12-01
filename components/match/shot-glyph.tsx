import type { ShotKind } from "./labels";

/**
 * ESPN-style shot markers, drawn on a white disc so they read on any pitch or goal background:
 * goal = football, save = ⊘, block = ⊙, off target = empty ring. `color` should be the club's light-theme
 * colour (dark enough to read on white). Units are whatever the parent SVG uses.
 */
export function ShotGlyph({ kind, cx, cy, r, color, dashed = false, weight = 1 }: { kind: ShotKind; cx: number; cy: number; r: number; color: string; dashed?: boolean; weight?: number }) {
  const sw = r * 0.2 * weight;
  if (kind === "goal") {
    // Football: white ball, club-colour outline, centre pentagon and five seams to the rim.
    const pent = Array.from({ length: 5 }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return [cx + Math.cos(a) * r * 0.4, cy + Math.sin(a) * r * 0.4, cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92];
    });
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={color} strokeWidth={sw} />
        <polygon points={pent.map((p) => `${p[0]},${p[1]}`).join(" ")} fill={color} />
        {pent.map((p, i) => (
          <line key={i} x1={p[0]} y1={p[1]} x2={p[2]} y2={p[3]} stroke={color} strokeWidth={sw * 0.7} strokeLinecap="round" />
        ))}
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={color} strokeWidth={sw} strokeDasharray={dashed ? `${r * 0.5} ${r * 0.35}` : undefined} />
      {kind === "save" ? <line x1={cx + r * 0.6} y1={cy - r * 0.6} x2={cx - r * 0.6} y2={cy + r * 0.6} stroke={color} strokeWidth={sw} strokeLinecap="round" /> : null}
      {kind === "block" ? <circle cx={cx} cy={cy} r={r * 0.38} fill={color} /> : null}
    </g>
  );
}

/** Inline legend icon. Neutral dark grey by default: the disc is white in both themes, so currentColor would vanish in dark mode. */
export function GlyphIcon({ kind, color = "#4b4f56", className }: { kind: ShotKind; color?: string; className?: string }) {
  return (
    <svg viewBox="-10 -10 20 20" className={className ?? "size-3.5"} aria-hidden>
      <ShotGlyph kind={kind} cx={0} cy={0} r={8} color={color} weight={1.5} />
    </svg>
  );
}
