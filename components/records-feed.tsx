"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import type { RecordCard } from "@/lib/data/types";
import type { TeamLiteMap } from "@/lib/lite";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const FILTERS: { key: "all" | RecordCard["category"]; label: string }[] = [
  { key: "all", label: "All" },
  { key: "club", label: "Club" },
  { key: "player", label: "Player" },
  { key: "match", label: "Match" },
];

const TAG: Record<RecordCard["category"], string> = {
  club: "bg-pl-green/15 text-pl-green",
  player: "bg-pl-cyan/15 text-pl-cyan",
  match: "bg-pl-pink/15 text-pl-pink",
  stadium: "bg-pl-yellow/15 text-pl-yellow",
};

/** F1 "Stats & Records" feed with filter chips. */
export function RecordsFeed({ cards, teams, limit = 8 }: { cards: RecordCard[]; teams: TeamLiteMap; limit?: number }) {
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]["key"]>("all");
  const shown = cards.filter((c) => filter === "all" || c.category === filter).slice(0, limit);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold ring-1 transition-colors",
              filter === f.key ? "bg-foreground text-background ring-foreground" : "bg-transparent ring-border hover:bg-muted",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((c) => {
          const t = c.teamId ? teams[c.teamId] : undefined;
          const href = c.playerId ? `/players/${c.playerId}` : c.fixtureId ? `/fixtures/${c.fixtureId}` : t ? `/clubs/${t.slug}` : undefined;
          const inner = (
            <div className="flex h-full flex-col gap-2 rounded-lg bg-muted/40 p-3 ring-1 ring-border/60 transition-colors hover:bg-muted/70">
              <div className="flex items-center justify-between">
                <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase", TAG[c.category])}>{c.category}</span>
                {c.value ? <span className="text-xs font-bold tabular">{c.value}</span> : null}
              </div>
              <div className="text-sm leading-snug font-bold">{c.title}</div>
              <p className="text-xs leading-snug text-muted-foreground">{c.body}</p>
              <div className="mt-auto flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  {t ? (
                    <>
                      <img src={t.badge} alt="" className="size-4" /> {t.shortName}
                    </>
                  ) : (
                    "Premier League"
                  )}
                </span>
                {c.date ? (
                  <span className="inline-flex items-center gap-1 rounded bg-background/60 px-1.5 py-0.5">
                    <CalendarDays className="size-3" /> {fmtDate(c.date, { day: "2-digit", month: "short" })}
                  </span>
                ) : null}
              </div>
            </div>
          );
          return href ? (
            <Link key={c.id} href={href} className="block">
              {inner}
            </Link>
          ) : (
            <div key={c.id}>{inner}</div>
          );
        })}
        {!shown.length ? <div className="col-span-full py-6 text-center text-sm text-muted-foreground">Nothing here yet.</div> : null}
      </div>
    </div>
  );
}
