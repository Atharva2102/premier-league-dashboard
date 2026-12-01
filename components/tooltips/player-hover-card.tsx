"use client";

import Link from "next/link";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { PlayerPhoto } from "@/components/media/player-photo";
import type { PlayerLite, TeamLite } from "@/lib/lite";
import { cn } from "@/lib/utils";

export const POS_LABEL: Record<PlayerLite["position"], string> = {
  GKP: "Goalkeeper",
  DEF: "Defender",
  MID: "Midfielder",
  FWD: "Forward",
};

export function PlayerHoverCard({
  player,
  team,
  children,
  className,
}: {
  player: PlayerLite;
  team: TeamLite | undefined;
  children: React.ReactNode;
  className?: string;
}) {
  const stats: [string, string][] =
    player.position === "GKP"
      ? [
          ["CS", String(player.cleanSheets)],
          ["Saves", String(player.saves)],
          ["Min", String(player.minutes)],
          ["Pts", String(player.totalPoints)],
        ]
      : [
          ["G", String(player.goals)],
          ["A", String(player.assists)],
          ["xG", player.xG.toFixed(2)],
          ["Min", String(player.minutes)],
        ];
  const primary = team?.primary ?? "#37003c";
  return (
    <HoverCard>
      <HoverCardTrigger render={<Link href={`/players/${player.id}`} className={cn("font-medium hover:underline", className)} />}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent className="w-72 overflow-hidden p-0">
        <div
          className="relative flex items-end gap-3 px-3 pt-3"
          style={{
            background: `linear-gradient(135deg, color-mix(in oklab, ${primary} 75%, black), color-mix(in oklab, ${primary} 25%, var(--popover)))`,
          }}
        >
          {team ? <img src={team.badge} alt="" className="absolute -top-4 -right-4 size-24 opacity-15" /> : null}
          <PlayerPhoto src={player.photo} name={player.name} size={72} className="relative -mb-px" />
          <div className="relative min-w-0 flex-1 pb-2 text-white">
            <div className="truncate text-sm font-bold">{player.name}</div>
            <div className="truncate text-[11px] opacity-85">
              {team?.name ?? "—"} · {POS_LABEL[player.position]}
              {player.squadNumber ? ` · #${player.squadNumber}` : ""}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-4 divide-x divide-border/60 border-t border-border/60 bg-popover">
          {stats.map(([k, v]) => (
            <div key={k} className="px-2 py-1.5 text-center">
              <div className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{k}</div>
              <div className="text-sm font-bold tabular">{v}</div>
            </div>
          ))}
        </div>
        {player.news ? <div className="border-t border-border/60 px-3 py-1.5 text-[11px] text-loss">{player.news}</div> : null}
      </HoverCardContent>
    </HoverCard>
  );
}
