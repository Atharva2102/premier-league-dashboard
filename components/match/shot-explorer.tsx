"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import type { MatchShots, Shot } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import type { MatchColors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { BODY_LABEL, KIND_LABEL, kindOf, OUTCOME_LABEL, SITUATION_LABEL, type ShotKind } from "./labels";
import { GlyphIcon, ShotGlyph } from "./shot-glyph";
import { GoalMouth, inMouthView, MOUTH_VIEW, mouthY, PITCH_L, PITCH_W, PitchMarkings, placeInGoal, placeShot } from "./pitch";

const KINDS: ShotKind[] = ["goal", "save", "off", "block"];
type Period = "all" | "1" | "2";

const selectClass =
  "h-8 rounded-md bg-muted/60 px-2.5 pr-7 text-xs font-semibold ring-1 ring-border/60 outline-none focus-visible:ring-2 focus-visible:ring-ring appearance-none bg-[length:12px] bg-[right_0.5rem_center] bg-no-repeat";
const chevron = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;

/**
 * ESPN-style shot map: period / player / outcome filters, the pitch, and a detail card for the selected shot
 * that can be stepped through ("3 of 19"). Hover shows a quick tooltip; click, tap or Enter selects.
 */
export function ShotExplorer({ data, home, away, colors }: { data: MatchShots; home: TeamLite; away: TeamLite; colors: MatchColors }) {
  const [period, setPeriod] = useState<Period>("all");
  const [player, setPlayer] = useState("all");
  const [kinds, setKinds] = useState<Set<ShotKind>>(() => new Set(KINDS));
  const [bySize, setBySize] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const glyph = (s: Shot) => (s.side === "home" ? colors.light.home : colors.light.away);
  const team = (s: Shot) => (s.side === "home" ? home : away);

  const players = useMemo(() => {
    const by = (side: "home" | "away") => [...new Set(data.shots.filter((s) => s.side === side).map((s) => s.player))].sort((a, b) => a.localeCompare(b));
    return { home: by("home"), away: by("away") };
  }, [data]);

  const filtered = data.shots.filter(
    (s) =>
      (period === "all" || String(Math.min(s.period, 2)) === period) &&
      (player === "all" || (player === "side:home" ? s.side === "home" : player === "side:away" ? s.side === "away" : `${s.side}:${s.player}` === player)) &&
      kinds.has(kindOf(s.outcome)),
  );
  const selected = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const index = selected ? filtered.indexOf(selected) : -1;
  const hovered = data.shots.find((s) => s.id === hoverId) ?? null;
  const pos = hovered ? placeShot(hovered) : null;
  const sel = selected ? placeShot(selected) : null;
  const radius = (s: Shot) => (bySize ? 0.9 + 2.6 * Math.sqrt(s.xg) : 1.45);
  // Draw big markers first so small ones stay clickable; the selected shot last.
  const ordered = [...filtered].sort((a, b) => Number(a.id === selected?.id) - Number(b.id === selected?.id) || radius(b) - radius(a));

  const step = (d: number) => {
    if (!filtered.length) return;
    setSelectedId(filtered[(index + d + filtered.length) % filtered.length].id);
  };
  const toggleKind = (k: ShotKind) =>
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k) && next.size > 1) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <div className="flex flex-col gap-3">
      {/* Filters: one row above the chart */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="shot-period">
          Period
        </label>
        <select id="shot-period" value={period} onChange={(e) => setPeriod(e.target.value as Period)} className={selectClass} style={{ backgroundImage: chevron }}>
          <option value="all">All periods</option>
          <option value="1">First half</option>
          <option value="2">Second half</option>
        </select>
        <label className="sr-only" htmlFor="shot-player">
          Player
        </label>
        <select id="shot-player" value={player} onChange={(e) => setPlayer(e.target.value)} className={cn(selectClass, "max-w-48")} style={{ backgroundImage: chevron }}>
          <option value="all">All players</option>
          <optgroup label={home.name}>
            <option value="side:home">All {home.shortName}</option>
            {players.home.map((p) => (
              <option key={p} value={`home:${p}`}>
                {p}
              </option>
            ))}
          </optgroup>
          <optgroup label={away.name}>
            <option value="side:away">All {away.shortName}</option>
            {players.away.map((p) => (
              <option key={p} value={`away:${p}`}>
                {p}
              </option>
            ))}
          </optgroup>
        </select>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show outcomes">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kinds.has(k)}
              onClick={() => toggleKind(k)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition-colors",
                kinds.has(k) ? "bg-foreground/10 text-foreground ring-border" : "text-muted-foreground ring-border/50 hover:text-foreground",
              )}
            >
              <GlyphIcon kind={k} className={cn("size-3.5", !kinds.has(k) && "opacity-50")} />
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={bySize}
          onClick={() => setBySize((v) => !v)}
          className={cn(
            "ml-auto h-8 rounded-full px-3 text-xs font-semibold ring-1 transition-colors",
            bySize ? "bg-foreground/10 text-foreground ring-border" : "text-muted-foreground ring-border/50 hover:text-foreground",
          )}
        >
          Size by xG
        </button>
      </div>

      {/* Pitch */}
      <div className="relative overflow-hidden rounded-lg">
        <svg viewBox={`-2.5 -1.5 ${PITCH_L + 5} ${PITCH_W + 3}`} className="block w-full touch-manipulation" role="img" aria-label={`Shot map, ${filtered.length} shots shown`} onPointerLeave={() => setHoverId(null)}>
          <rect x={-2.5} y={-1.5} width={PITCH_L + 5} height={PITCH_W + 3} style={{ fill: "light-dark(#4f9a5c, #1d5a34)" }} />
          <PitchMarkings />
          {selected && sel && sel.gy !== null ? (
            <line x1={sel.cx} y1={sel.cy} x2={sel.gx} y2={sel.gy} stroke="#fff" strokeWidth={0.32} strokeDasharray="0.1 0.75" strokeLinecap="round" pointerEvents="none" />
          ) : null}
          {selected && sel && sel.gy !== null ? <circle cx={sel.gx} cy={sel.gy} r={0.55} fill="#fff" pointerEvents="none" /> : null}
          {ordered.map((s) => {
            const p = placeShot(s);
            const r = radius(s);
            const isSel = s.id === selected?.id;
            return (
              <g
                key={s.id}
                tabIndex={0}
                role="button"
                aria-pressed={isSel}
                aria-label={`${s.minuteLabel} ${s.player}, ${OUTCOME_LABEL[s.outcome].toLowerCase()}, ${s.xg.toFixed(2)} xG`}
                className="cursor-pointer outline-none [&:focus-visible>circle:last-child]:stroke-[0.5]"
                onPointerEnter={() => setHoverId(s.id)}
                onClick={() => setSelectedId(s.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(s.id);
                  }
                }}
                onFocus={() => setHoverId(s.id)}
                onBlur={() => setHoverId(null)}
              >
                <circle cx={p.cx} cy={p.cy} r={Math.max(r, 2.2)} fill="transparent" />
                {isSel ? <circle cx={p.cx} cy={p.cy} r={r + 0.9} fill="#fff" fillOpacity={0.35} /> : null}
                <ShotGlyph kind={kindOf(s.outcome)} cx={p.cx} cy={p.cy} r={r} color={glyph(s)} dashed={s.outcome === "woodwork"} />
                <circle cx={p.cx} cy={p.cy} r={r + 0.45} fill="none" stroke="#fff" strokeWidth={isSel ? 0.35 : 0} />
              </g>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute top-2 left-3 flex items-center gap-1.5 text-[11px] font-bold text-white/90">
          <img src={away.badge} alt="" className="size-4" /> {away.abbr} shoot ←
        </div>
        <div className="pointer-events-none absolute top-2 right-3 flex items-center gap-1.5 text-[11px] font-bold text-white/90">
          → {home.abbr} shoot <img src={home.badge} alt="" className="size-4" />
        </div>
        {hovered && pos ? (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: `${((pos.cx + 2.5) / (PITCH_L + 5)) * 100}%`,
              top: `${((pos.cy + 1.5) / (PITCH_W + 3)) * 100}%`,
              transform: `translate(${pos.cx < PITCH_L * 0.25 ? "-12px" : pos.cx > PITCH_L * 0.75 ? "calc(-100% + 12px)" : "-50%"}, ${pos.cy > PITCH_W / 2 ? "calc(-100% - 14px)" : "14px"})`,
            }}
          >
            <ChartTooltip
              badge={team(hovered).badge}
              title={hovered.player}
              subtitle={`${hovered.minuteLabel} · ${OUTCOME_LABEL[hovered.outcome]}`}
              rows={[
                { label: data.source === "opta" ? "xG" : "xG (est.)", value: hovered.xg.toFixed(2) },
                ...(hovered.xgot !== null && hovered.xgot > 0 ? [{ label: "xGOT", value: hovered.xgot.toFixed(2) }] : []),
                { label: "Shot", value: BODY_LABEL[hovered.bodyPart] },
                { label: "Situation", value: SITUATION_LABEL[hovered.situation] },
                ...(hovered.distanceYards !== null ? [{ label: "Distance", value: `${hovered.distanceYards} yds` }] : []),
                ...(hovered.targetZone && hovered.outcome !== "blocked" ? [{ label: "Goal zone", value: hovered.targetZone }] : []),
                ...(hovered.assist ? [{ label: "Assist", value: hovered.assist }] : []),
              ]}
            />
          </div>
        ) : null}
        {!filtered.length ? <div className="absolute inset-0 grid place-items-center text-sm font-semibold text-white/90">No shots match these filters</div> : null}
      </div>

      {/* Selected shot */}
      {selected ? <ShotDetail shot={selected} team={team(selected)} color={glyph(selected)} index={index} total={filtered.length} onStep={step} xgSource={data.source} /> : null}
    </div>
  );
}

function ShotDetail({ shot, team, color, index, total, onStep, xgSource }: { shot: Shot; team: TeamLite; color: string; index: number; total: number; onStep: (d: number) => void; xgSource: MatchShots["source"] }) {
  const inGoal = placeInGoal(shot);
  const badge =
    shot.outcome === "goal"
      ? "bg-emerald-600 text-white"
      : shot.outcome === "saved"
        ? "bg-sky-700 text-white"
        : shot.outcome === "blocked"
          ? "bg-zinc-600 text-white"
          : "bg-rose-700 text-white";
  const cells: [string, string][] = [
    [shot.xg.toFixed(2), xgSource === "opta" ? "xG" : "xG (est.)"],
    [shot.xgot !== null ? shot.xgot.toFixed(2) : "—", "xGOT"],
    [shot.distanceYards !== null ? `${shot.distanceYards} yds` : "—", "Distance"],
    [SITUATION_LABEL[shot.situation], "Situation"],
    [BODY_LABEL[shot.bodyPart], "Shot type"],
    [shot.outcome === "blocked" ? "Blocked" : (shot.targetZone ?? "—"), "Goal zone"],
  ];
  return (
    <div
      className="grid gap-3 rounded-lg bg-muted/30 p-3 ring-1 ring-border/60 sm:grid-cols-[minmax(0,15rem)_1fr]"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onStep(-1);
        if (e.key === "ArrowRight") onStep(1);
      }}
    >
      <div className="relative">
        <svg viewBox={`${MOUTH_VIEW.x0} 0 ${MOUTH_VIEW.x1 - MOUTH_VIEW.x0} ${MOUTH_VIEW.z1}`} className="block w-full rounded-md" role="img" aria-label={inGoal ? `Shot reached the goal ${shot.targetZone ?? ""}` : "Goal frame"}>
          <GoalMouth>{inGoal && inMouthView(inGoal) && shot.outcome !== "blocked" ? <ShotGlyph kind={kindOf(shot.outcome)} cx={inGoal.x} cy={mouthY(inGoal.z)} r={0.26} color={color} /> : null}</GoalMouth>
        </svg>
        <span className={cn("absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold", badge)}>{OUTCOME_LABEL[shot.outcome]}</span>
        {inGoal && !inMouthView(inGoal) && shot.outcome !== "blocked" ? (
          <span className="absolute right-1.5 bottom-1.5 rounded bg-background/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">Wide of the frame</span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="flex items-start gap-2.5">
          <img src={team.badge} alt="" className="mt-0.5 size-7" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{shot.player}</div>
            <div className="truncate text-[11px] text-muted-foreground">
              {team.shortName}
              {shot.assist ? ` · assisted by ${shot.assist}` : ""}
            </div>
          </div>
          <div className="text-xl leading-none font-black tabular">{shot.minuteLabel}</div>
        </div>
        <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
          {cells.map(([v, l]) => (
            <div key={l} className="min-w-0">
              <dd className="truncate text-sm font-bold tabular">{v}</dd>
              <dt className="text-[10px] text-muted-foreground">{l}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground tabular">
            {index + 1} of {total}
          </span>
          <div className="flex gap-1">
            <button type="button" onClick={() => onStep(-1)} aria-label="Previous shot" className="grid size-8 place-items-center rounded-full ring-1 ring-border/70 hover:bg-muted">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" onClick={() => onStep(1)} aria-label="Next shot" className="grid size-8 place-items-center rounded-full ring-1 ring-border/70 hover:bg-muted">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
