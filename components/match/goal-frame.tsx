"use client";

import { useState } from "react";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import type { MatchShots, Shot } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import type { MatchColors } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { BODY_LABEL, KIND_LABEL, kindOf, OUTCOME_LABEL, SITUATION_LABEL, type ShotKind } from "./labels";
import { GlyphIcon, ShotGlyph } from "./shot-glyph";
import { GoalMouth, inMouthView, MOUTH_VIEW, mouthY, placeInGoal } from "./pitch";

/** Where each attempt reached the goal line, seen from the pitch (as ESPN's "Shots" view). Blocks are left out. */
export function GoalFrame({ data, home, away, colors }: { data: MatchShots; home: TeamLite; away: TeamLite; colors: MatchColors }) {
  const [side, setSide] = useState<"home" | "away">("home");
  const [hover, setHover] = useState<Shot | null>(null);
  const team = side === "home" ? home : away;
  const color = side === "home" ? colors.light.home : colors.light.away;
  const shots = data.shots.filter((s) => s.side === side && s.outcome !== "blocked");
  const placed = shots.map((s) => ({ s, p: placeInGoal(s) })).filter((x): x is { s: Shot; p: { x: number; z: number } } => x.p !== null);
  const visible = placed.filter((x) => inMouthView(x.p));
  const hidden = shots.length - visible.length;
  const order: ShotKind[] = ["off", "save", "goal"];
  visible.sort((a, b) => order.indexOf(kindOf(a.s.outcome)) - order.indexOf(kindOf(b.s.outcome)));
  const W = MOUTH_VIEW.x1 - MOUTH_VIEW.x0;

  return (
    <div className="flex flex-col gap-3">
      <div className="mx-auto inline-flex rounded-full bg-muted/60 p-1 ring-1 ring-border/60" role="group" aria-label="Team">
        {(["home", "away"] as const).map((k) => {
          const t = k === "home" ? home : away;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={side === k}
              onClick={() => {
                setSide(k);
                setHover(null);
              }}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-bold transition-colors", side === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            >
              <img src={t.badge} alt="" className="size-4" /> {t.abbr}
            </button>
          );
        })}
      </div>
      <div className="relative">
        {hidden > 0 ? (
          <div className="absolute top-1.5 left-1/2 z-[1] -translate-x-1/2 rounded bg-background/85 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground ring-1 ring-border/60">
            {hidden} shot{hidden > 1 ? "s" : ""} out of view
          </div>
        ) : null}
        <svg viewBox={`${MOUTH_VIEW.x0} 0 ${W} ${MOUTH_VIEW.z1}`} className="block w-full rounded-md" role="img" aria-label={`${team.name}: ${visible.length} attempts on or near goal`} onPointerLeave={() => setHover(null)}>
          <GoalMouth>
            {visible.map(({ s, p }) => (
              <g
                key={s.id}
                tabIndex={0}
                role="button"
                aria-label={`${s.minuteLabel} ${s.player}, ${OUTCOME_LABEL[s.outcome].toLowerCase()}`}
                className="cursor-pointer outline-none"
                onPointerEnter={() => setHover(s)}
                onFocus={() => setHover(s)}
                onBlur={() => setHover(null)}
              >
                <circle cx={p.x} cy={mouthY(p.z)} r={0.42} fill="transparent" />
                <ShotGlyph kind={kindOf(s.outcome)} cx={p.x} cy={mouthY(p.z)} r={0.2} color={color} dashed={s.outcome === "woodwork"} />
                {hover?.id === s.id ? <circle cx={p.x} cy={mouthY(p.z)} r={0.3} fill="none" style={{ stroke: "light-dark(#111, #fff)" }} strokeWidth={0.04} /> : null}
              </g>
            ))}
          </GoalMouth>
        </svg>
        {hover
          ? (() => {
              const p = placeInGoal(hover)!;
              const left = (p.x - MOUTH_VIEW.x0) / W;
              const top = mouthY(p.z) / MOUTH_VIEW.z1;
              return (
                <div
                  className="pointer-events-none absolute z-10"
                  style={{ left: `${left * 100}%`, top: `${top * 100}%`, transform: `translate(${left < 0.3 ? "-10px" : left > 0.7 ? "calc(-100% + 10px)" : "-50%"}, ${top > 0.5 ? "calc(-100% - 12px)" : "12px"})` }}
                >
                  <ChartTooltip
                    badge={team.badge}
                    title={hover.player}
                    subtitle={`${hover.minuteLabel} · ${OUTCOME_LABEL[hover.outcome]}`}
                    rows={[
                      { label: "xG", value: hover.xg.toFixed(2) },
                      ...(hover.xgot !== null && hover.xgot > 0 ? [{ label: "xGOT", value: hover.xgot.toFixed(2) }] : []),
                      ...(hover.targetZone ? [{ label: "Goal zone", value: hover.targetZone }] : []),
                      { label: "Shot", value: BODY_LABEL[hover.bodyPart] },
                      { label: "Situation", value: SITUATION_LABEL[hover.situation] },
                      ...(hover.distanceYards !== null ? [{ label: "Distance", value: `${hover.distanceYards} yds` }] : []),
                      ...(hover.assist ? [{ label: "Assist", value: hover.assist }] : []),
                    ]}
                  />
                </div>
              );
            })()
          : null}
      </div>
      <div className="flex justify-center gap-4 text-[11px] text-muted-foreground">
        {(["goal", "save", "off"] as const).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <GlyphIcon kind={k} /> {KIND_LABEL[k]}
          </span>
        ))}
      </div>
    </div>
  );
}
