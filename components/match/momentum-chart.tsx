"use client";

import { useId, useState } from "react";
import type { MomentumPoint } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import type { MatchColors } from "@/lib/colors";
import { hatch } from "./stat-rows";

export type MomentumMarker = { minute: number; side: "home" | "away"; kind: "goal" | "red"; label: string };

const H = 120;
const MID = H / 2;
const AMP = MID - 16;

/**
 * FotMob-style momentum: home pressure above the line, away below, a smoothed area per half with goals and red
 * cards marked on the side that scored or was sent off. Hover or tap for the minute.
 */
export function MomentumChart({
  points,
  firstHalfLength,
  markers,
  home,
  away,
  colors,
}: {
  points: MomentumPoint[];
  firstHalfLength: number;
  markers: MomentumMarker[];
  home: TeamLite;
  away: TeamLite;
  colors: MatchColors;
}) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<MomentumPoint | null>(null);
  if (!points.length) return null;
  const total = Math.max(firstHalfLength + 45, Math.ceil(points[points.length - 1].minute + 0.5));
  const W = total * 6;
  const x = (m: number) => (m / total) * W;
  const y = (v: number) => MID - v * AMP;

  const area = (half: MomentumPoint[]) => {
    if (!half.length) return "";
    const start = half[0].minute - 0.5;
    const end = half[half.length - 1].minute + 0.5;
    const pts = half.map((p) => `${x(p.minute).toFixed(1)},${y(p.value).toFixed(1)}`);
    return `M${x(start).toFixed(1)},${MID} L${x(start).toFixed(1)},${y(half[0].value).toFixed(1)} L${pts.join(" L")} L${x(end).toFixed(1)},${y(half[half.length - 1].value).toFixed(1)} L${x(end).toFixed(1)},${MID} Z`;
  };
  const d = area(points.filter((p) => p.period === 1)) + " " + area(points.filter((p) => p.period === 2));
  const minuteLabel = (p: MomentumPoint) => (p.period === 1 ? `${Math.floor(p.minute) + 1}'` : `${45 + Math.floor(p.minute - firstHalfLength) + 1}'`);
  const leader = hover ? (hover.value > 0.08 ? home.name : hover.value < -0.08 ? away.name : null) : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const m = ((e.clientX - r.left) / r.width) * total;
    let best = points[0];
    for (const p of points) if (Math.abs(p.minute - m) < Math.abs(best.minute - m)) best = p;
    setHover(best);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="inline-flex items-center gap-1.5">
          <img src={home.badge} alt="" className="size-5" />
          <span className="size-2.5 rounded-sm" style={{ background: colors.home }} /> {home.abbr}
        </span>
        <span className="text-[11px] font-semibold text-muted-foreground tabular" aria-live="polite">
          {hover ? `${minuteLabel(hover)}${leader ? ` · ${leader} on top` : " · even"}` : "Hover for the minute"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          {away.abbr} <span className="size-2.5 rounded-sm" style={{ background: hatch(colors.away) }} />
          <img src={away.badge} alt="" className="size-5" />
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H + 14}`}
        className="block w-full touch-none select-none"
        role="img"
        aria-label={`Match momentum: ${home.name} above the line, ${away.name} below`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <clipPath id={`top-${id}`}>
            <rect x={0} y={0} width={W} height={MID} />
          </clipPath>
          <clipPath id={`bot-${id}`}>
            <rect x={0} y={MID} width={W} height={MID} />
          </clipPath>
          <pattern id={`hatch-${id}`} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={5} height={5} style={{ fill: colors.away }} fillOpacity={0.55} />
            <rect width={2.2} height={5} style={{ fill: colors.away }} />
          </pattern>
        </defs>
        <path d={d} clipPath={`url(#top-${id})`} style={{ fill: colors.home }} />
        <path d={d} clipPath={`url(#bot-${id})`} fill={`url(#hatch-${id})`} />
        <line x1={0} x2={W} y1={MID} y2={MID} className="stroke-muted-foreground/50" strokeWidth={1} strokeDasharray="2 3" />
        <line x1={x(firstHalfLength)} x2={x(firstHalfLength)} y1={6} y2={H - 6} className="stroke-muted-foreground/60" strokeWidth={1} strokeDasharray="3 3" />
        {markers.map((m, i) => {
          const cx = x(Math.min(total - 0.5, Math.max(0.5, m.minute)));
          const cy = m.side === "home" ? 8 : H - 8;
          return m.kind === "goal" ? (
            <g key={i}>
              <title>{m.label}</title>
              <circle cx={cx} cy={cy} r={5} fill="#fff" stroke="#111" strokeWidth={1.2} />
              <path d={`M${cx - 2} ${cy - 1} L${cx} ${cy - 2.6} L${cx + 2} ${cy - 1} L${cx + 1.3} ${cy + 1.8} L${cx - 1.3} ${cy + 1.8} Z`} fill="#111" />
            </g>
          ) : (
            <g key={i}>
              <title>{m.label}</title>
              <rect x={cx - 3} y={cy - 4.5} width={6} height={9} rx={1} fill="#e5262f" />
            </g>
          );
        })}
        {hover ? <line x1={x(hover.minute)} x2={x(hover.minute)} y1={0} y2={H} className="stroke-foreground/70" strokeWidth={1} /> : null}
        <g className="fill-muted-foreground text-[10px] font-semibold">
          <text x={2} y={H + 11}>
            0&apos;
          </text>
          <text x={x(firstHalfLength)} y={H + 11} textAnchor="middle">
            HT
          </text>
          <text x={W - 2} y={H + 11} textAnchor="end">
            FT
          </text>
        </g>
      </svg>
    </div>
  );
}
