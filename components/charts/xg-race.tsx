"use client";

import { useMemo, useRef, useState } from "react";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import type { MatchShots } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";

const VW = 640;
const VH = 380;
const M = { l: 34, r: 14, t: 14, b: 28 };
const PW = VW - M.l - M.r;
const PH = VH - M.t - M.b;

type Side = "home" | "away";
type Marker = { side: Side; t: number; cum: number; label: string; detail: string; own: boolean };

/**
 * Cumulative expected goals through the match for both sides, with goals marked. The time axis runs
 * first half (including its stoppage time), then second half, so a 45'+3' chance sits before 46'.
 */
export function XgRace({ data, home, away, colors }: { data: MatchShots; home: TeamLite; away: TeamLite; colors: { home: string; away: string } }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [marker, setMarker] = useState<Marker | null>(null);

  const model = useMemo(() => {
    const events = [...data.shots.map((s) => ({ ...s, kind: "shot" as const })), ...data.ownGoals.map((o) => ({ ...o, kind: "og" as const, xg: 0 }))];
    const h1End = Math.max(45, ...events.filter((e) => e.period === 1).map((e) => e.minute));
    const h2End = Math.max(90, ...events.filter((e) => e.period >= 2).map((e) => e.minute));
    const toT = (minute: number, period: number) => (period === 1 ? Math.min(minute, h1End) : h1End + Math.max(0, minute - 45));
    const T = h1End + (h2End - 45);
    const series: Record<Side, { t: number; cum: number }[]> = { home: [{ t: 0, cum: 0 }], away: [{ t: 0, cum: 0 }] };
    const markers: Marker[] = [];
    const ordered = events.map((e) => ({ ...e, t: toT(e.minute, e.period) })).sort((a, b) => a.t - b.t);
    const cum = { home: 0, away: 0 };
    for (const e of ordered) {
      if (e.kind === "shot") {
        cum[e.side] += e.xg;
        series[e.side].push({ t: e.t, cum: cum[e.side] });
        if (e.outcome === "goal") markers.push({ side: e.side, t: e.t, cum: cum[e.side], label: e.player, detail: `${e.minuteLabel} · ${e.xg.toFixed(2)} xG${e.situation === "penalty" ? " · penalty" : ""}`, own: false });
      } else {
        markers.push({ side: e.side, t: e.t, cum: cum[e.side], label: `${e.player} (own goal)`, detail: `${e.minuteLabel} · no xG`, own: true });
      }
    }
    series.home.push({ t: T, cum: cum.home });
    series.away.push({ t: T, cum: cum.away });
    const yMax = Math.max(1, Math.ceil(Math.max(cum.home, cum.away) * 2 + 0.3) / 2);
    return { series, markers, h1End, T, yMax, ordered };
  }, [data]);

  const x = (t: number) => M.l + (t / model.T) * PW;
  const y = (v: number) => M.t + PH - (v / model.yMax) * PH;
  const step = (pts: { t: number; cum: number }[]) => pts.map((p, i) => (i === 0 ? `M ${x(p.t)} ${y(p.cum)}` : `H ${x(p.t)} V ${y(p.cum)}`)).join(" ");
  const area = (pts: { t: number; cum: number }[]) => `${step(pts)} V ${y(0)} H ${x(0)} Z`;

  const yTicks: number[] = [];
  const tickStep = model.yMax > 3 ? 1 : 0.5;
  for (let v = 0; v <= model.yMax + 1e-9; v += tickStep) yTicks.push(v);
  const minuteTicks = [
    { t: 0, label: "0'" },
    { t: 15, label: "15'" },
    { t: 30, label: "30'" },
    { t: model.h1End, label: "HT" },
    { t: model.h1End + 15, label: "60'" },
    { t: model.h1End + 30, label: "75'" },
    { t: model.h1End + 45, label: "90'" },
  ];

  const at = (side: Side, t: number) => {
    let v = 0;
    for (const p of model.series[side]) if (p.t <= t) v = p.cum;
    return v;
  };
  const scoreAt = (t: number) => {
    const goals = { home: 0, away: 0 };
    for (const m of model.markers) if (m.t <= t) goals[m.side]++;
    return goals;
  };
  const minuteLabel = (t: number) => {
    if (t <= 45) return `${Math.max(1, Math.round(t))}'`;
    if (t <= model.h1End) return `45'+${Math.round(t - 45)}'`;
    const m = Math.round(t - model.h1End + 45);
    return m > 90 ? `90'+${m - 90}'` : `${m}'`;
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * VW;
    const t = ((vx - M.l) / PW) * model.T;
    setHoverT(t < 0 || t > model.T ? null : t);
  };

  const hoverScore = hoverT !== null ? scoreAt(hoverT) : null;

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="block w-full touch-none select-none"
        role="img"
        aria-label={`Expected goals race: ${home.name} ${data.xg.home.toFixed(2)}, ${away.name} ${data.xg.away.toFixed(2)}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHoverT(null)}
      >
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={M.l} x2={VW - M.r} y1={y(v)} y2={y(v)} stroke="var(--foreground)" strokeOpacity={v === 0 ? 0.25 : 0.08} />
            <text x={M.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize={10} fill="var(--muted-foreground)" className="tabular">
              {v.toFixed(tickStep < 1 ? 1 : 0)}
            </text>
          </g>
        ))}
        <rect x={x(45)} y={M.t} width={Math.max(0, x(model.h1End) - x(45))} height={PH} fill="var(--foreground)" fillOpacity={0.035} />
        <line x1={x(model.h1End)} x2={x(model.h1End)} y1={M.t} y2={M.t + PH} stroke="var(--foreground)" strokeOpacity={0.2} strokeDasharray="3 3" />
        {minuteTicks.map((m) => (
          <text key={m.label} x={x(m.t)} y={VH - 9} textAnchor="middle" fontSize={10} fill="var(--muted-foreground)" fontWeight={m.label === "HT" ? 700 : 400}>
            {m.label}
          </text>
        ))}

        {(["away", "home"] as const).map((side) => (
          <g key={side}>
            <path d={area(model.series[side])} fill={colors[side]} fillOpacity={0.08} />
            <path d={step(model.series[side])} fill="none" stroke={colors[side]} strokeWidth={2.25} strokeLinejoin="round" />
          </g>
        ))}

        {hoverT !== null ? <line x1={x(hoverT)} x2={x(hoverT)} y1={M.t} y2={M.t + PH} stroke="var(--foreground)" strokeOpacity={0.35} pointerEvents="none" /> : null}

        {model.markers.map((m, i) => (
          <g
            key={i}
            tabIndex={0}
            role="button"
            aria-label={`Goal, ${m.label}, ${m.detail}`}
            className="cursor-pointer outline-none"
            onPointerEnter={() => setMarker(m)}
            onPointerLeave={() => setMarker(null)}
            onFocus={() => setMarker(m)}
            onBlur={() => setMarker(null)}
          >
            <circle cx={x(m.t)} cy={y(m.cum)} r={9} fill="transparent" />
            <circle cx={x(m.t)} cy={y(m.cum)} r={5.5} fill={m.own ? "var(--background)" : colors[m.side]} stroke={m.own ? colors[m.side] : "var(--background)"} strokeWidth={1.75} />
            {marker === m ? <circle cx={x(m.t)} cy={y(m.cum)} r={8.5} fill="none" stroke="var(--foreground)" strokeWidth={1} /> : null}
          </g>
        ))}
      </svg>

      {marker ? (
        <Floating left={x(marker.t) / VW} top={y(marker.cum) / VH}>
          <ChartTooltip badge={marker.side === "home" ? home.badge : away.badge} title={marker.label} subtitle={marker.detail} />
        </Floating>
      ) : hoverT !== null && hoverScore ? (
        <Floating left={x(hoverT) / VW} top={0.08}>
          <ChartTooltip
            title={minuteLabel(hoverT)}
            subtitle={`Score ${hoverScore.home}–${hoverScore.away}`}
            rows={[
              { label: <Swatch color={colors.home}>{home.abbr}</Swatch>, value: `${at("home", hoverT).toFixed(2)} xG` },
              { label: <Swatch color={colors.away}>{away.abbr}</Swatch>, value: `${at("away", hoverT).toFixed(2)} xG` },
            ]}
          />
        </Floating>
      ) : null}
    </div>
  );
}

function Swatch({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

/** Tooltip anchored at a fraction of the chart box, kept inside it horizontally. */
function Floating({ left, top, children }: { left: number; top: number; children: React.ReactNode }) {
  const shift = left < 0.25 ? "0%" : left > 0.75 ? "-100%" : "-50%";
  return (
    <div className="pointer-events-none absolute z-10" style={{ left: `${left * 100}%`, top: `${top * 100}%`, transform: `translate(${shift}, ${top > 0.5 ? "calc(-100% - 12px)" : "12px"})` }}>
      {children}
    </div>
  );
}
