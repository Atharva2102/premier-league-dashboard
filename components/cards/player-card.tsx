"use client";

import Link from "next/link";
import { PlayerPhoto } from "@/components/media/player-photo";
import { RichTooltip } from "@/components/tooltips/stat-tooltip";
import type { PlayerLite, TeamLite } from "@/lib/lite";
import { gradeFor } from "@/lib/format";
import { cn } from "@/lib/utils";

const GRADE_CLASS: Record<string, string> = {
  A: "bg-win/20 text-win",
  B: "bg-pl-cyan/20 text-pl-cyan",
  C: "bg-muted text-foreground/80",
  D: "bg-pl-yellow/20 text-pl-yellow",
  E: "bg-loss/15 text-loss",
  F: "bg-loss/25 text-loss",
};

/** F1 "Drivers" card: club-tinted gradient, badge watermark, cut-out photo, shirt number, graded form. */
export function PlayerCard({ player, team, compact = false }: { player: PlayerLite; team: TeamLite | undefined; compact?: boolean }) {
  const primary = team?.primary ?? "#37003c";
  const grade = gradeFor(player.form, [7, 5.5, 4, 2.5, 1]);
  const gk = player.position === "GKP";
  const stats: [string, string, string][] = gk
    ? [
        ["CS", String(player.cleanSheets), "cleanSheets"],
        ["SV", String(player.saves), "saves"],
      ]
    : [
        ["G", String(player.goals), "goals"],
        ["A", String(player.assists), "assists"],
      ];
  return (
    <Link
      href={`/players/${player.id}`}
      className={cn(
        "group relative block overflow-hidden rounded-xl ring-1 ring-border/70 transition-all hover:-translate-y-0.5 hover:ring-foreground/30",
        compact ? "h-40" : "h-52",
      )}
      style={{
        background: `linear-gradient(135deg, color-mix(in oklab, ${primary} 60%, var(--card)) 0%, color-mix(in oklab, ${primary} 22%, var(--card)) 50%, var(--card) 100%)`,
      }}
    >
      {team ? (
        <img
          src={team.badge}
          alt=""
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-16 size-40 -translate-y-1/2 opacity-[0.13] transition-transform duration-500 group-hover:scale-110"
        />
      ) : null}
      <PlayerPhoto
        src={player.photo}
        name={player.name}
        size={compact ? 150 : 200}
        className="absolute -right-2 -bottom-6 drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:scale-[1.04]"
        style={{ height: compact ? 150 : 200, width: compact ? 150 : 200, objectFit: "cover", objectPosition: "top" }}
      />
      <div className="relative flex h-full flex-col justify-between p-3.5">
        <div className="max-w-[62%]">
          <div className={cn("truncate font-extrabold tracking-tight", compact ? "text-base" : "text-lg")} style={{ color: `color-mix(in oklab, ${team?.secondary ?? "#fff"} 40%, white)` }}>
            {player.webName}
          </div>
          <div className="truncate text-[11px] text-foreground/75">{team?.name ?? "—"}</div>
          {player.squadNumber ? <div className="mt-1 font-mono text-xl font-black text-foreground/80 tabular">{player.squadNumber}</div> : null}
        </div>
        <div className="flex items-center gap-1.5">
          {stats.map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-md bg-background/60 px-1.5 py-0.5 text-[11px] backdrop-blur">
              <span className="text-[9px] font-bold text-muted-foreground">{k}</span>
              <span className="font-bold tabular">{v}</span>
            </span>
          ))}
          <RichTooltip
            content={
              <div className="text-xs">
                <div className="font-semibold">Form grade {grade}</div>
                <div className="text-[10px] text-muted-foreground">FPL points per match over the last 30 days: {player.form.toFixed(1)}</div>
              </div>
            }
          >
            <span className={cn("inline-flex size-5 items-center justify-center rounded-md text-[10px] font-black", GRADE_CLASS[grade])}>{grade}</span>
          </RichTooltip>
        </div>
      </div>
    </Link>
  );
}
