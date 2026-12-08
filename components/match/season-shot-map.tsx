"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SeasonShot } from "@/lib/data/season-shots";
import { cn } from "@/lib/utils";
import { BODY_LABEL, KIND_LABEL, kindOf, OUTCOME_LABEL, SITUATION_LABEL, type ShotKind } from "./labels";
import { GlyphIcon, ShotGlyph } from "./shot-glyph";

type Opp = { abbr: string; name: string; badge: string };
type Situ = "all" | "open" | "set" | "pen";
const KINDS: ShotKind[] = ["goal", "save", "off", "block"];
const SITU_LABEL: Record<Situ, string> = { all: "All situations", open: "Open play", set: "Set pieces", pen: "Penalties" };
const situOf = (s: SeasonShot): Situ => (s.situation === "penalty" ? "pen" : s.situation === "open-play" || s.situation === "fast-break" ? "open" : "set");

// Attacking half, goal at the top, in metres. The shooter's right is the screen's right.
const W = 68;
const H = 52.5;
const place = (s: SeasonShot) => ({ x: W - (s.y / 100) * W, y: ((100 - s.x) / 100) * 105 });

/**
 * Every shot a player (or club) took this season on one half pitch. Opta xG per shot; click a shot to open the
 * match. With `against`, a For / Against switch shows the shots the club conceded too.
 */
export function SeasonShotMap({
  shots,
  against,
  color,
  opponents,
  showShooter = false,
}: {
  shots: SeasonShot[];
  against?: SeasonShot[];
  /** Club colour readable on white (the markers sit on white discs). */
  color: string;
  opponents: Record<number, Opp>;
  showShooter?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"for" | "against">("for");
  const [situ, setSitu] = useState<Situ>("all");
  const [kinds, setKinds] = useState<Set<ShotKind>>(() => new Set(KINDS));
  const [hover, setHover] = useState<SeasonShot | null>(null);

  const base = mode === "for" ? shots : (against ?? []);
  const shown = base.filter((s) => (situ === "all" || situOf(s) === situ) && kinds.has(kindOf(s.outcome)));
  const markColor = mode === "for" ? color : "#4b4f56";
  const ordered = [...shown].sort((a, b) => Number(a.outcome === "goal") - Number(b.outcome === "goal") || b.xg - a.xg);

  const sum = (f: (s: SeasonShot) => number) => shown.reduce((a, s) => a + f(s), 0);
  const goals = shown.filter((s) => s.outcome === "goal").length;
  const onTarget = shown.filter((s) => s.outcome === "goal" || s.outcome === "saved").length;
  const xg = sum((s) => s.xg);
  const dist = shown.filter((s) => s.distanceYards !== null);
  const totals: [string, string][] = [
    [String(shown.length), "Shots"],
    [String(onTarget), "On target"],
    [String(goals), "Goals"],
    [xg.toFixed(2), "xG"],
    [shown.length ? (xg / shown.length).toFixed(2) : "—", "xG per shot"],
    [dist.length ? `${Math.round(dist.reduce((a, s) => a + (s.distanceYards ?? 0), 0) / dist.length)} yds` : "—", "Avg distance"],
  ];

  const toggleKind = (k: ShotKind) =>
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k) && next.size > 1) next.delete(k);
      else next.add(k);
      return next;
    });
  const pos = hover ? place(hover) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {against ? (
          <div className="inline-flex rounded-full bg-muted/60 p-0.5 ring-1 ring-border/60" role="group" aria-label="Shots">
            {(["for", "against"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setHover(null);
                }}
                className={cn("rounded-full px-3 py-1 text-xs font-bold", mode === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
              >
                {m === "for" ? "Shots taken" : "Shots conceded"}
              </button>
            ))}
          </div>
        ) : null}
        <Select value={situ} onValueChange={(v) => v && setSitu(v as Situ)}>
          <SelectTrigger size="sm" className="min-w-36" aria-label="Situation">
            <SelectValue>{(v: Situ) => SITU_LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SITU_LABEL) as Situ[]).map((k) => (
              <SelectItem key={k} value={k}>
                {SITU_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show outcomes">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kinds.has(k)}
              onClick={() => toggleKind(k)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1",
                kinds.has(k) ? "bg-foreground/10 text-foreground ring-border" : "text-muted-foreground ring-border/50 hover:text-foreground",
              )}
            >
              <GlyphIcon kind={k} className={cn("size-3.5", !kinds.has(k) && "opacity-50")} />
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
      </div>

      {/* Owner's sketch: the pitch large on the left, the totals stacked beside it (stacked below on mobile). */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="relative w-full">
          <svg
            viewBox={`-2 -3 ${W + 4} ${H + 4.5}`}
            className="block w-full"
            role="img"
            aria-label={`Season shot map: ${shown.length} shots, ${goals} goals, ${xg.toFixed(2)} xG`}
            onPointerLeave={() => setHover(null)}
          >
            <HalfPitch />
            {ordered.map((s) => {
              const p = place(s);
              // Smaller than the match map: a season puts dozens of shots in the same few square metres.
              const r = 0.6 + 1.55 * Math.sqrt(s.xg);
              const opp = opponents[s.opponentId];
              const open = () => router.push(`/fixtures/${s.fixtureId}`);
              return (
                <g
                  key={`${s.fixtureId}-${s.id}`}
                  tabIndex={0}
                  role="link"
                  aria-label={`${showShooter ? `${s.player}, ` : ""}${s.minuteLabel} v ${opp?.name ?? "opponent"}, ${OUTCOME_LABEL[s.outcome].toLowerCase()}, ${s.xg.toFixed(2)} xG`}
                  className="cursor-pointer outline-none"
                  opacity={hover && hover !== s ? 0.45 : 1}
                  onPointerEnter={() => setHover(s)}
                  onFocus={() => setHover(s)}
                  onBlur={() => setHover(null)}
                  onClick={open}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") open();
                  }}
                >
                  <circle cx={p.x} cy={p.y} r={Math.max(r, 1.8)} fill="transparent" />
                  <ShotGlyph kind={kindOf(s.outcome)} cx={p.x} cy={p.y} r={r} color={markColor} dashed={s.outcome === "woodwork"} />
                </g>
              );
            })}
          </svg>
          {hover && pos ? (
            <div
              className="pointer-events-none absolute z-10"
              style={{
                left: `${((pos.x + 2) / (W + 4)) * 100}%`,
                top: `${((pos.y + 3) / (H + 4.5)) * 100}%`,
                transform: `translate(${pos.x < W * 0.3 ? "-10px" : pos.x > W * 0.7 ? "calc(-100% + 10px)" : "-50%"}, ${pos.y > H / 2 ? "calc(-100% - 14px)" : "14px"})`,
              }}
            >
              <ChartTooltip
                badge={opponents[mode === "for" ? hover.opponentId : hover.teamId]?.badge}
                title={showShooter || mode === "against" ? hover.player : `${hover.wasHome ? "v" : "at"} ${opponents[hover.opponentId]?.name ?? ""}`}
                subtitle={
                  mode === "for" && showShooter
                    ? `${hover.wasHome ? "v" : "at"} ${opponents[hover.opponentId]?.abbr ?? ""} · GW${hover.gameweek ?? "?"} · ${hover.minuteLabel} · ${OUTCOME_LABEL[hover.outcome]}`
                    : `GW${hover.gameweek ?? "?"} · ${hover.minuteLabel} · ${OUTCOME_LABEL[hover.outcome]}`
                }
                rows={[
                  { label: "xG", value: hover.xg.toFixed(2) },
                  ...(hover.xgot ? [{ label: "xGOT", value: hover.xgot.toFixed(2) }] : []),
                  {
                    label: "Situation",
                    value: SITUATION_LABEL[hover.situation],
                  },
                  { label: "Shot", value: BODY_LABEL[hover.bodyPart] },
                  ...(hover.distanceYards !== null
                    ? [
                        {
                          label: "Distance",
                          value: `${hover.distanceYards} yds`,
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          ) : null}
          {!shown.length ? <div className="absolute inset-0 grid place-items-center text-sm font-semibold text-white/90">No shots match these filters</div> : null}
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 lg:auto-rows-fr lg:gap-3">
          {totals.map(([v, l]) => (
            <div key={l} className="flex flex-col justify-center rounded-lg bg-muted/40 px-3 py-2 ring-1 ring-border/50 lg:px-5">
              <dd className="text-base font-extrabold tabular lg:text-3xl">{v}</dd>
              <dt className="text-[10px] text-muted-foreground lg:text-sm">{l}</dt>
            </div>
          ))}
        </dl>
      </div>
      <p className="text-center text-[11px] text-muted-foreground">
        Marker size shows xG from ESPN&apos;s per-shot data (Opta). The season xG published by FPL can differ by a few tenths. Select a shot to open the match.
      </p>
    </div>
  );
}

function HalfPitch() {
  const line = {
    fill: "none",
    stroke: "#ffffff",
    strokeOpacity: 0.55,
    strokeWidth: 0.3,
  } as const;
  const arcDy = 16.5 - 11;
  const arcDx = Math.sqrt(9.15 ** 2 - arcDy ** 2);
  return (
    <g aria-hidden>
      <rect x={-2} y={-3} width={W + 4} height={H + 4.5} style={{ fill: "light-dark(#4f9a5c, #1d5a34)" }} />
      {Array.from({ length: 6 }, (_, i) => (i % 2 ? <rect key={i} x={0} y={(i * H) / 6} width={W} height={H / 6} fill="#fff" fillOpacity={0.045} /> : null))}
      <rect x={0} y={0} width={W} height={H} {...line} />
      <rect x={(W - 40.32) / 2} y={0} width={40.32} height={16.5} {...line} />
      <rect x={(W - 18.32) / 2} y={0} width={18.32} height={5.5} {...line} />
      <rect x={(W - 7.32) / 2} y={-1.6} width={7.32} height={1.6} {...line} strokeOpacity={0.8} />
      <circle cx={W / 2} cy={11} r={0.35} fill="#fff" fillOpacity={0.6} />
      <path d={`M ${W / 2 - arcDx} 16.5 A 9.15 9.15 0 0 0 ${W / 2 + arcDx} 16.5`} {...line} />
      <path d={`M ${W / 2 - 9.15} ${H} A 9.15 9.15 0 0 1 ${W / 2 + 9.15} ${H}`} {...line} />
    </g>
  );
}
