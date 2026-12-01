"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlayerPhoto } from "@/components/media/player-photo";
import { PlayerHoverCard } from "@/components/tooltips/player-hover-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { StatBar } from "@/components/charts/stat-bar";
import { SortToggle, type SortDir } from "@/components/sort-toggle";
import type { PlayerLite, TeamLiteMap } from "@/lib/lite";
import { cn } from "@/lib/utils";

export type Board = {
  key: string;
  label: string;
  short: string;
  glossary: string;
  decimals: number;
  group: "Attack" | "Defence" | "Discipline" | "FPL";
  rows: { rank: number; player: PlayerLite; value: number }[];
};

const GROUPS: Board["group"][] = ["Attack", "Defence", "Discipline", "FPL"];

export function Leaderboards({ boards, teams, initialKey }: { boards: Board[]; teams: TeamLiteMap; initialKey?: string }) {
  const router = useRouter();
  const first = boards.find((b) => b.key === initialKey) ?? boards[0];
  const [group, setGroup] = React.useState<Board["group"]>(first.group);
  const [key, setKey] = React.useState(first.key);
  const inGroup = boards.filter((b) => b.group === group);
  const board = boards.find((b) => b.key === key) ?? inGroup[0];
  const [dir, setDir] = React.useState<SortDir>("desc");
  // "desc" is the board's natural order (leader first); "asc" flips it. Ranks stay the real ranks.
  const rows = dir === "desc" ? board.rows : [...board.rows].reverse();
  const max = Math.max(...board.rows.map((r) => Math.abs(r.value)), 0.0001);
  const fmt = (v: number) => (board.decimals ? v.toFixed(board.decimals) : String(v));

  const select = (k: string) => {
    setKey(k);
    router.replace(`/stats/players?tab=${k}`, { scroll: false });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          value={group}
          onValueChange={(v) => {
            const g = v as Board["group"];
            setGroup(g);
            const firstKey = boards.find((b) => b.group === g)?.key;
            if (firstKey) select(firstKey);
          }}
        >
          <TabsList>
            {GROUPS.map((g) => (
              <TabsTrigger key={g} value={g}>
                {g}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="hidden flex-wrap gap-1 md:flex">
          {inGroup.map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => select(b.key)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold ring-1 transition-colors",
                b.key === board.key ? "bg-foreground text-background ring-foreground" : "ring-border hover:bg-muted",
              )}
            >
              {b.label}
            </button>
          ))}
        </div>
        <Select value={board.key} onValueChange={(v) => v && select(v)}>
          <SelectTrigger size="sm" className="md:hidden">
            <SelectValue>{(v: string) => boards.find((b) => b.key === v)?.label ?? v}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {inGroup.map((b) => (
              <SelectItem key={b.key} value={b.key}>
                {b.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                <th className="w-8 py-2 text-left">Pos</th>
                <th className="py-2 text-left">Player</th>
                <th className="hidden px-2 py-2 text-left sm:table-cell">Club</th>
                <th className="px-2 py-2 text-right">Min</th>
                <th className="w-40 px-2 py-2 text-right">
                  <span className="inline-flex items-center justify-end gap-1">
                    <StatTooltip glossary={board.glossary}>{board.short}</StatTooltip>
                    <SortToggle dir={dir} onToggle={() => setDir((d) => (d === "desc" ? "asc" : "desc"))} label={board.label} />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const t = teams[r.player.teamId];
                return (
                  <tr key={r.player.id} className="border-t border-border/60 hover:bg-muted/40">
                    <td className="py-1.5 font-bold tabular">{r.rank}</td>
                    <td className="py-1.5">
                      <span className="inline-flex items-center gap-2">
                        <PlayerPhoto src={r.player.photoSmall} name={r.player.name} size={30} rounded />
                        <span className="flex flex-col leading-tight">
                          <PlayerHoverCard player={r.player} team={t}>
                            {r.player.name}
                          </PlayerHoverCard>
                          <span className="text-[10px] text-muted-foreground">{r.player.position}</span>
                        </span>
                      </span>
                    </td>
                    <td className="hidden px-2 py-1.5 sm:table-cell">
                      {t ? (
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <img src={t.badge} alt="" className="size-4" /> {t.shortName}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-2 py-1.5 text-right text-xs text-muted-foreground tabular">{r.player.minutes}</td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center justify-end gap-2">
                        <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:block">
                          <div className="h-full rounded-full" style={{ width: `${(Math.abs(r.value) / max) * 100}%`, background: t?.chart ?? "var(--pl-pink)" }} />
                        </div>
                        <span className="w-12 text-right font-extrabold tabular">{fmt(r.value)}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <div className="mb-2 text-xs font-bold text-muted-foreground">Top 10 · {board.label}</div>
          <StatBar
            rows={board.rows.slice(0, 10).map((r) => ({
              id: r.player.webName,
              label: r.player.name,
              subtitle: teams[r.player.teamId]?.name,
              value: Number(fmt(r.value)),
              color: teams[r.player.teamId]?.chart ?? "#e90052",
              badge: teams[r.player.teamId]?.badge,
            }))}
            valueLabel={board.label}
            decimals={board.decimals}
          />
        </div>
      </div>
    </div>
  );
}
