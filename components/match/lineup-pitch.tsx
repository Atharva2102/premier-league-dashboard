"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Footprints } from "lucide-react";
import { PlayerPhoto } from "@/components/media/player-photo";
import { SectionCard } from "@/components/section-card";
import type { LineupPlayer } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import { cn } from "@/lib/utils";
import { pitchLayout } from "./lineup-layout";

/** FPL details for a line-up player, joined on ESPN athlete id. */
export type LineupInfo = { id: number; webName: string; photo: string; price: number; goals: number; assists: number; points: number };

type View = "match" | "price" | "season" | "points";
const VIEWS: { id: View; label: string }[] = [
  { id: "match", label: "Match" },
  { id: "season", label: "Season G+A" },
  { id: "points", label: "FPL points" },
  { id: "price", label: "FPL price" },
];

type Side = { team: TeamLite; formation: string | null; players: LineupPlayer[] };

/**
 * FotMob-style line-ups: both XIs on one pitch (home attacking right on wide screens, upwards on phones), each player
 * with photo, number, goals, assists, cards and substitution, then both benches. FotMob's transfer values have no
 * free source, so the chips switch between FPL figures instead.
 */
export function LineupPitch({ home, away, info }: { home: Side; away: Side; info: Record<string, LineupInfo> }) {
  const [view, setView] = useState<View>("match");
  const homeRows = pitchLayout(home.players, home.formation);
  const awayRows = pitchLayout(away.players, away.formation);
  const chip = (p: LineupPlayer) => <PlayerChip key={`${p.espnId ?? p.name}`} p={p} info={p.espnId ? info[p.espnId] : undefined} view={view} />;

  return (
    <div className="flex flex-col gap-4">
      <SectionCard title="Line-ups" description="Starting XIs and formations from Opta via ESPN · select a player for their profile">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <TeamHead team={home.team} formation={home.formation} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show on player chips">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                onClick={() => setView(v.id)}
                className={cn("rounded-full px-3.5 py-1.5 text-sm font-bold ring-1", view === v.id ? "bg-foreground text-background ring-foreground" : "text-muted-foreground ring-border/60 hover:text-foreground")}
              >
                {v.label}
              </button>
            ))}
          </div>
          <TeamHead team={away.team} formation={away.formation} reverse />
        </div>

        {/* Wide screens: a dark horizontal pitch, height capped so it fits the screen like FotMob's. */}
        <div className="relative hidden h-[clamp(500px,44vw,660px)] w-full overflow-hidden rounded-xl bg-muted/50 ring-1 ring-foreground/10 md:block">
          <PitchMarkings horizontal />
          {place(homeRows, "home", true).map(({ p, left, top }) => (
            <Slot key={`h-${p.espnId ?? p.name}`} left={left} top={top}>
              {chip(p)}
            </Slot>
          ))}
          {place(awayRows, "away", true).map(({ p, left, top }) => (
            <Slot key={`a-${p.espnId ?? p.name}`} left={left} top={top}>
              {chip(p)}
            </Slot>
          ))}
        </div>

        {/* Phones: vertical pitch, home at the bottom attacking upwards. */}
        <div className="relative aspect-[68/150] w-full overflow-hidden rounded-xl bg-muted/50 ring-1 ring-foreground/10 md:hidden">
          <PitchMarkings />
          {place(homeRows, "home", false).map(({ p, left, top }) => (
            <Slot key={`h-${p.espnId ?? p.name}`} left={left} top={top}>
              {chip(p)}
            </Slot>
          ))}
          {place(awayRows, "away", false).map(({ p, left, top }) => (
            <Slot key={`a-${p.espnId ?? p.name}`} left={left} top={top}>
              {chip(p)}
            </Slot>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Substitutes" description={view === "match" ? undefined : `Showing ${VIEWS.find((v) => v.id === view)?.label}`}>
        <div className="grid gap-6 md:grid-cols-2">
          <Bench side={home} info={info} view={view} />
          <Bench side={away} info={info} view={view} />
        </div>
      </SectionCard>
    </div>
  );
}

/**
 * Pitch position of every starter, in percent. Rows run from the goalkeeper (by its own goal line) to the forwards
 * (just short of halfway); within a row, the team's left comes first.
 */
function place(rows: LineupPlayer[][], side: "home" | "away", horizontal: boolean) {
  const n = rows.length;
  return rows.flatMap((row, i) => {
    const depth = n > 1 ? 6 + (i / (n - 1)) * 37 : 6; // 6% (keeper) to 43% of the pitch length
    return row.map((p, j) => {
      const across = 7 + ((j + 0.5) / row.length) * 86; // 0 = team's left touchline
      if (horizontal) {
        // Home attacks right, so its left is the top; away attacks left, its left is the bottom.
        return side === "home" ? { p, left: depth, top: across } : { p, left: 100 - depth, top: 100 - across };
      }
      // Home attacks up, its left is the screen's left; away attacks down, its left is the screen's right.
      return side === "home" ? { p, left: across, top: 100 - depth } : { p, left: 100 - across, top: depth };
    });
  });
}

function Slot({ left, top, children }: { left: number; top: number; children: React.ReactNode }) {
  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${top}%` }}>
      {children}
    </div>
  );
}

function TeamHead({ team, formation, reverse }: { team: TeamLite; formation: string | null; reverse?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5 text-base font-bold", reverse && "flex-row-reverse")}>
      <img src={team.badge} alt="" className="size-8" />
      <span>{team.name}</span>
      {formation ? <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-sm font-semibold text-muted-foreground">{formation}</span> : null}
    </div>
  );
}

const shortName = (name: string) => {
  const parts = name.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : name;
};

function chipValue(view: View, info: LineupInfo | undefined): string | null {
  if (!info || view === "match") return null;
  if (view === "price") return `£${info.price.toFixed(1)}m`;
  if (view === "points") return `${info.points} pts`;
  return `${info.goals}G ${info.assists}A`;
}

/** FotMob-style player: photo, sub minute above, card to the left, goal and assist badges below, name underneath. */
function PlayerChip({ p, info, view }: { p: LineupPlayer; info: LineupInfo | undefined; view: View }) {
  const value = chipValue(view, info);
  const goals = p.goals + p.ownGoals;
  const body = (
    <div className="flex w-[4.4rem] flex-col items-center text-center md:w-24 lg:w-28">
      <div className="relative">
        {p.subbedOut ? (
          <span className="absolute -top-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-0.5 text-[10px] font-bold whitespace-nowrap text-foreground/90 md:-top-5 md:text-xs" title={`Substituted ${p.subMinute ?? ""}`}>
            {p.subMinute}
            <span className="grid size-4 place-items-center rounded-full bg-[#e5262f] text-white">
              <ArrowDownLeft className="size-3" strokeWidth={3} />
            </span>
          </span>
        ) : null}
        {info ? (
          <PlayerPhoto
            src={info.photo}
            name={p.name}
            size={56}
            rounded
            className="size-9 rounded-full bg-foreground/10 md:size-12 lg:size-14"
            // PlayerPhoto pins width/height inline; clear them so the responsive size classes apply.
            style={{ width: undefined, height: undefined }}
          />
        ) : (
          <div className="grid size-9 place-items-center rounded-full bg-foreground/10 font-mono text-sm font-black md:size-12 md:text-base lg:size-14">{p.jersey ?? ""}</div>
        )}
        {value ? <span className="absolute -top-2 -right-5 rounded-full bg-win px-1.5 py-px text-xs font-extrabold whitespace-nowrap text-[#0d0612] tabular">{value}</span> : null}
        {p.redCards ? (
          <span className="absolute top-1/2 -left-3.5 h-4 w-3 -translate-y-1/2 rounded-[3px] bg-[#e5262f]" title="Sent off" />
        ) : p.yellowCards ? (
          <span className="absolute top-1/2 -left-3.5 h-4 w-3 -translate-y-1/2 rounded-[3px] bg-[#ffd400]" title="Booked" />
        ) : null}
        {goals ? (
          <span className="absolute -right-1.5 -bottom-1 flex h-5 min-w-5 items-center justify-center gap-px rounded-full bg-white px-0.5 text-[11px] font-black text-[#111] shadow" title={`${p.goals} goal${p.goals === 1 ? "" : "s"}${p.ownGoals ? `, ${p.ownGoals} own goal` : ""}`}>
            ⚽{goals > 1 ? goals : ""}
            {p.ownGoals ? <span className="text-[#c8102e]">OG</span> : null}
          </span>
        ) : null}
        {p.assists ? (
          <span className="absolute -bottom-1 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-0.5 text-[11px] font-black text-[#111] shadow" title={`${p.assists} assist${p.assists === 1 ? "" : "s"}`}>
            <Footprints className="size-3" strokeWidth={2.5} />
            {p.assists > 1 ? p.assists : ""}
          </span>
        ) : null}
      </div>
      <span className="mt-1 line-clamp-1 text-xs leading-tight font-semibold md:mt-1.5 md:line-clamp-2 md:text-sm lg:text-[15px]">
        <span className="hidden font-normal text-muted-foreground md:inline">{p.jersey} </span>
        {info?.webName ?? shortName(p.name)}
      </span>
    </div>
  );
  return info ? (
    <Link href={`/players/${info.id}`} className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${p.name}, number ${p.jersey ?? "unknown"}`}>
      {body}
    </Link>
  ) : (
    body
  );
}

/** One side's bench: players who came on (by minute), then the unused ones. Follows the pitch's view switch. */
function Bench({ side, info, view }: { side: Side; info: Record<string, LineupInfo>; view: View }) {
  const bench = side.players.filter((p) => !p.starter);
  const used = bench.filter((p) => p.subbedIn).sort((a, b) => parseInt(a.subMinute ?? "0") - parseInt(b.subMinute ?? "0"));
  const unused = bench.filter((p) => !p.subbedIn);
  const row = (p: LineupPlayer, i: number) => {
    const fpl = p.espnId ? info[p.espnId] : undefined;
    const name = fpl ? (
      <Link href={`/players/${fpl.id}`} className="hover:underline">
        {p.name}
      </Link>
    ) : (
      p.name
    );
    return (
      <li key={`${p.espnId ?? p.name}-${i}`} className={cn("flex items-center gap-3 py-2", !p.subbedIn && "text-muted-foreground")}>
        {fpl ? <PlayerPhoto src={fpl.photo} name={p.name} size={40} rounded className="size-10 rounded-full bg-muted" /> : <span className="grid size-10 place-items-center rounded-full bg-muted font-mono text-sm font-bold">{p.jersey}</span>}
        <span className="w-6 text-right font-mono text-sm tabular">{p.jersey}</span>
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{name}</span>
        {p.goals ? <span className="text-sm">⚽{p.goals > 1 ? p.goals : ""}</span> : null}
        {p.redCards ? <span className="h-3 w-2 rounded-[2px] bg-[#e5262f]" title="Sent off" /> : p.yellowCards ? <span className="h-3 w-2 rounded-[2px] bg-[#ffd400]" title="Booked" /> : null}
        {chipValue(view, fpl) ? <span className="rounded-full bg-win px-2 py-0.5 text-xs font-extrabold whitespace-nowrap text-[#0d0612] tabular">{chipValue(view, fpl)}</span> : null}
        {p.subbedIn ? (
          <span className="inline-flex items-center gap-0.5 text-sm font-bold text-win">
            <ArrowUpRight className="size-3.5" />
            {p.subMinute}
          </span>
        ) : null}
      </li>
    );
  };
  return (
    <div>
      <div className="mb-1 flex items-center gap-2 text-base font-bold">
        <img src={side.team.badge} alt="" className="size-6" /> {side.team.name}
      </div>
      <ul className="divide-y divide-border/50">{used.map(row)}</ul>
      {unused.length ? (
        <>
          <div className="mt-3 mb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">Unused</div>
          <ul className="divide-y divide-border/40">{unused.map(row)}</ul>
        </>
      ) : null}
    </div>
  );
}

/**
 * Pitch markings drawn with CSS borders rather than a stretched SVG, so the centre circle stays round whatever the
 * pitch's height-to-width ratio. Boxes are sized from the real pitch (105 x 68 m).
 */
function PitchMarkings({ horizontal = false }: { horizontal?: boolean }) {
  const line = "absolute border-foreground/15";
  return horizontal ? (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className={cn(line, "inset-y-0 left-1/2 border-l")} />
      <div className={cn(line, "top-1/2 left-1/2 aspect-square h-[27%] -translate-1/2 rounded-full border")} />
      <div className={cn(line, "top-[20.35%] left-0 h-[59.3%] w-[15.7%] border border-l-0")} />
      <div className={cn(line, "top-[36.5%] left-0 h-[27%] w-[5.2%] border border-l-0")} />
      <div className={cn(line, "top-[20.35%] right-0 h-[59.3%] w-[15.7%] border border-r-0")} />
      <div className={cn(line, "top-[36.5%] right-0 h-[27%] w-[5.2%] border border-r-0")} />
    </div>
  ) : (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className={cn(line, "inset-x-0 top-1/2 border-t")} />
      <div className={cn(line, "top-1/2 left-1/2 aspect-square w-[27%] -translate-1/2 rounded-full border")} />
      <div className={cn(line, "top-0 left-[20.35%] h-[15.7%] w-[59.3%] border border-t-0")} />
      <div className={cn(line, "top-0 left-[36.5%] h-[5.2%] w-[27%] border border-t-0")} />
      <div className={cn(line, "bottom-0 left-[20.35%] h-[15.7%] w-[59.3%] border border-b-0")} />
      <div className={cn(line, "bottom-0 left-[36.5%] h-[5.2%] w-[27%] border border-b-0")} />
    </div>
  );
}
