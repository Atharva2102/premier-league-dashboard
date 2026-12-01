"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { PlayerCard } from "@/components/cards/player-card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PlayerLite, TeamLiteMap } from "@/lib/lite";

type SortKey = "goals" | "assists" | "totalPoints" | "form" | "minutes" | "price" | "selectedBy";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "totalPoints", label: "FPL points" },
  { key: "goals", label: "Goals" },
  { key: "assists", label: "Assists" },
  { key: "form", label: "Form" },
  { key: "minutes", label: "Minutes" },
  { key: "price", label: "Price" },
  { key: "selectedBy", label: "Ownership" },
];
const PAGE = 48;

export function PlayersGrid({ players, teams, initialClub }: { players: PlayerLite[]; teams: TeamLiteMap; initialClub?: string }) {
  const clubs = React.useMemo(() => Object.values(teams).sort((a, b) => a.name.localeCompare(b.name)), [teams]);
  const [q, setQ] = React.useState("");
  const [club, setClub] = React.useState<string>(initialClub && clubs.some((c) => c.slug === initialClub) ? initialClub : "all");
  const [pos, setPos] = React.useState<string[]>([]);
  const [sort, setSort] = React.useState<SortKey>("totalPoints");
  const deferredQ = React.useDeferredValue(q.trim().toLowerCase());
  // The page size resets whenever a filter changes: the stored limit only applies while its filter key matches.
  const filterKey = `${club}|${pos.join(",")}|${deferredQ}|${sort}`;
  const [page, setPage] = React.useState({ key: filterKey, limit: PAGE });
  const limit = page.key === filterKey ? page.limit : PAGE;

  const list = React.useMemo(() => {
    const teamId = club === "all" ? null : clubs.find((c) => c.slug === club)?.id;
    return players
      .filter((p) => (teamId ? p.teamId === teamId : true))
      .filter((p) => (pos.length ? pos.includes(p.position) : true))
      .filter((p) => (deferredQ ? p.name.toLowerCase().includes(deferredQ) || p.webName.toLowerCase().includes(deferredQ) : true))
      .sort((a, b) => b[sort] - a[sort] || b.minutes - a.minutes);
  }, [players, club, clubs, pos, deferredQ, sort]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search players" className="h-8 w-56 pl-7 text-sm" />
        </div>
        <Select value={club} onValueChange={(v) => v && setClub(v)}>
          <SelectTrigger size="sm" className="min-w-44">
            <SelectValue>{(v: string) => (v === "all" ? "All clubs" : (clubs.find((c) => c.slug === v)?.name ?? v))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clubs</SelectItem>
            {clubs.map((c) => (
              <SelectItem key={c.slug} value={c.slug}>
                <img src={c.badge} alt="" className="size-4" /> {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ToggleGroup multiple value={pos} onValueChange={(v) => setPos(v as string[])} size="sm" variant="outline">
          {(["GKP", "DEF", "MID", "FWD"] as const).map((p) => (
            <ToggleGroupItem key={p} value={p} className="px-2 text-xs">
              {p}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Select value={sort} onValueChange={(v) => v && setSort(v as SortKey)}>
          <SelectTrigger size="sm" className="min-w-36">
            <span className="text-muted-foreground">Sort:</span> <SelectValue>{(v: string) => SORTS.find((s) => s.key === v)?.label ?? v}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto text-xs text-muted-foreground">{list.length} players</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {list.slice(0, limit).map((p, i) => (
          <Reveal key={p.id} index={i}>
            <PlayerCard player={p} team={teams[p.teamId]} />
          </Reveal>
        ))}
      </div>
      {list.length > limit ? (
        <button type="button" onClick={() => setPage({ key: filterKey, limit: limit + PAGE })} className="mx-auto rounded-md px-4 py-2 text-sm font-semibold ring-1 ring-border hover:bg-muted">
          Show {Math.min(PAGE, list.length - limit)} more
        </button>
      ) : null}
      {!list.length ? <div className="py-10 text-center text-sm text-muted-foreground">No players match those filters.</div> : null}
    </div>
  );
}
