"use client";

import Link from "next/link";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { FormPills } from "@/components/form-pills";
import type { StandingLite, TeamLite, TeamLiteMap } from "@/lib/lite";
import { ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ClubHoverCard({
  team,
  teams,
  standing,
  children,
  className,
}: {
  team: TeamLite;
  teams: TeamLiteMap;
  standing?: StandingLite | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <HoverCard>
      <HoverCardTrigger render={<Link href={`/clubs/${team.slug}`} className={cn("font-medium hover:underline", className)} />}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent className="w-72 overflow-hidden p-0">
        <div
          className="relative flex items-center gap-3 px-3 py-3 text-white"
          style={{
            background: `linear-gradient(135deg, color-mix(in oklab, ${team.primary} 80%, black), color-mix(in oklab, ${team.primary} 30%, var(--popover)))`,
          }}
        >
          <img src={team.badge} alt="" className="size-12" />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{team.name}</div>
            <div className="truncate text-[11px] opacity-85">{team.nickname}</div>
          </div>
          <img src={team.kit} alt="" className="ml-auto size-12 drop-shadow" />
        </div>
        {standing ? (
          <div className="space-y-2 px-3 py-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold">
                {ordinal(standing.rank)} · {standing.points} pts
              </span>
              <span className="text-muted-foreground">
                P{standing.played} W{standing.won} D{standing.drawn} L{standing.lost}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                GF {standing.gf} · GA {standing.ga} · GD {standing.gd > 0 ? "+" : ""}
                {standing.gd}
              </span>
              <FormPills form={standing.form} teams={teams} />
            </div>
          </div>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}
