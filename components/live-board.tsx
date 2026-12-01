"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Radio, RefreshCw } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { EventTimeline } from "@/components/event-timeline";
import { useNow } from "@/hooks/use-now";
import type { LiveMatch } from "@/lib/data/types";
import type { TeamLiteMap } from "@/lib/lite";
import { fmtDate, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Payload = { matches: LiveMatch[]; live: boolean; fetchedAt: string };

/** Polls /api/live every 30 s while a match is in play (2 min otherwise) and renders each match with its timeline. */
export function LiveBoard({ initial, teams }: { initial: LiveMatch[]; teams: TeamLiteMap }) {
  const anyLiveInitial = initial.some((m) => m.state === "in");
  const { data, isFetching, refetch, dataUpdatedAt } = useQuery<Payload>({
    queryKey: ["live"],
    queryFn: async () => {
      const r = await fetch("/api/live", { cache: "no-store" });
      if (!r.ok) throw new Error("live feed unavailable");
      return r.json();
    },
    initialData: { matches: initial, live: anyLiveInitial, fetchedAt: "" },
    refetchInterval: (q) => (q.state.data?.live ? 30_000 : 120_000),
    refetchOnWindowFocus: true,
  });
  const matches = data.matches;
  const live = matches.filter((m) => m.state === "in");
  const byDate = new Map<string, LiveMatch[]>();
  for (const m of matches) {
    const k = fmtDate(m.date, { weekday: "long", day: "numeric", month: "long" });
    byDate.set(k, [...(byDate.get(k) ?? []), m]);
  }
  const now = useNow(15_000);
  const ago = now ? Math.max(0, Math.round((now - dataUpdatedAt) / 1000)) : 0;

  return (
    <SectionCard
      title={
        <span className="inline-flex items-center gap-2">
          {live.length ? <span className="live-dot inline-block size-2 rounded-full bg-pl-green" /> : <Radio className="size-4 text-muted-foreground" />}
          {live.length ? `${live.length} match${live.length > 1 ? "es" : ""} live` : "Matchday"}
        </span>
      }
      description={live.length ? "Scores refresh every 30 seconds" : "No match in play right now. The next matchday's fixtures are below."}
      action={
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted-foreground ring-1 ring-border hover:bg-muted"
        >
          <RefreshCw className={cn("size-3", isFetching && "animate-spin")} /> {isFetching ? "Updating" : now ? `Updated ${ago}s ago` : "Refresh"}
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        {[...byDate.entries()].map(([date, items]) => (
          <div key={date} className="flex flex-col gap-2">
            <div className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{date}</div>
            <div className="grid gap-3 lg:grid-cols-2">
              {items.map((m) => (
                <LiveMatchCard key={m.espnId} m={m} teams={teams} />
              ))}
            </div>
          </div>
        ))}
        {!matches.length ? <div className="py-8 text-center text-sm text-muted-foreground">The scoreboard feed has no fixtures in its current window.</div> : null}
      </div>
    </SectionCard>
  );
}

function LiveMatchCard({ m, teams }: { m: LiveMatch; teams: TeamLiteMap }) {
  const h = m.home.teamId !== null ? teams[m.home.teamId] : undefined;
  const a = m.away.teamId !== null ? teams[m.away.teamId] : undefined;
  const live = m.state === "in";
  const [open, setOpen] = React.useState(live);
  return (
    <div className={cn("rounded-xl p-3 ring-1 ring-border/60", live && "ring-pl-green/60 bg-pl-green/5")}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex items-center justify-end gap-2 text-right">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{h?.name ?? m.home.name}</div>
            <div className="text-[10px] text-muted-foreground">{m.home.form ? `Form ${m.home.form}` : ""}</div>
          </div>
          {h ? <img src={h.kit} alt="" className="size-10" /> : null}
          {h ? <img src={h.badge} alt="" className="size-7" /> : null}
        </div>
        <div className="flex flex-col items-center">
          {m.state === "pre" ? (
            <span className="rounded-md bg-muted px-2 py-0.5 text-sm font-bold tabular">{fmtTime(m.date)}</span>
          ) : (
            <span className={cn("rounded-md px-2.5 py-0.5 text-xl font-black tabular", live ? "bg-pl-green text-black" : "bg-muted")}>
              {m.home.score ?? 0}–{m.away.score ?? 0}
            </span>
          )}
          <span className={cn("mt-1 text-[10px] font-semibold", live ? "text-pl-green" : "text-muted-foreground")}>
            {live ? `${m.clock || m.statusShort}` : m.state === "post" ? "FT" : m.statusShort || "Kick-off"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {a ? <img src={a.badge} alt="" className="size-7" /> : null}
          {a ? <img src={a.kit} alt="" className="size-10" /> : null}
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{a?.name ?? m.away.name}</div>
            <div className="text-[10px] text-muted-foreground">{m.away.form ? `Form ${m.away.form}` : ""}</div>
          </div>
        </div>
      </div>
      {m.venue ? <div className="mt-2 text-center text-[10px] text-muted-foreground">{m.venue.name}{m.venue.city ? `, ${m.venue.city}` : ""}{m.attendance ? ` · ${m.attendance.toLocaleString()} attendance` : ""}</div> : null}
      {m.events.length ? (
        <div className="mt-2 border-t border-border/60 pt-2">
          <button type="button" onClick={() => setOpen((v) => !v)} className="mb-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground">
            {open ? "Hide" : "Show"} timeline ({m.events.length})
          </button>
          {open && m.home.teamId !== null ? <EventTimeline events={m.events} homeId={m.home.teamId} teams={teams} /> : null}
        </div>
      ) : null}
    </div>
  );
}
