import { Suspense } from "react";
import Link from "next/link";
import { getFixtureXg } from "@/lib/data";
import type { Fixture } from "@/lib/data/types";
import type { FixtureLite, TeamLiteMap } from "@/lib/lite";
import { fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * One fixture row: badges, names, score or kickoff, status pill. Links to the match sheet.
 * With `xgFor` (the full fixture), a finished match also shows Opta xG under the score, streamed in after the card.
 */
export function MatchCard({ fixture, teams, className, showGameweek = false, xgFor }: { fixture: FixtureLite; teams: TeamLiteMap; className?: string; showGameweek?: boolean; xgFor?: Fixture }) {
  const h = teams[fixture.homeId];
  const a = teams[fixture.awayId];
  const live = fixture.started && !fixture.finished;
  const played = fixture.finished && fixture.homeScore !== null && fixture.awayScore !== null;
  const homeWin = played && fixture.homeScore! > fixture.awayScore!;
  const awayWin = played && fixture.awayScore! > fixture.homeScore!;
  return (
    <Link
      href={`/fixtures/${fixture.id}`}
      className={cn(
        "grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg px-3 py-2 ring-1 ring-border/60 transition-colors hover:bg-muted/40 hover:ring-foreground/20",
        live && "ring-pl-green/50",
        className,
      )}
    >
      <div className="flex min-w-0 items-center justify-end gap-2 text-right">
        <span className={cn("truncate text-sm", homeWin ? "font-bold" : "font-medium", played && !homeWin && "text-foreground/70")}>
          <span className="hidden sm:inline">{h?.name}</span>
          <span className="sm:hidden">{h?.abbr}</span>
        </span>
        {h ? <img src={h.badge} alt="" className="size-6 shrink-0" loading="lazy" /> : null}
      </div>
      <div className="flex flex-col items-center">
        {played || live ? (
          <span className={cn("rounded-md px-2 py-0.5 text-sm font-extrabold tabular", live ? "bg-pl-green text-black" : "bg-muted")}>
            {fixture.homeScore ?? 0}–{fixture.awayScore ?? 0}
          </span>
        ) : (
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold tabular">{fmtTime(fixture.kickoff)}</span>
        )}
        <span className={cn("mt-0.5 text-[10px] font-semibold", live ? "text-pl-green" : "text-muted-foreground")}>
          {live ? `LIVE ${fixture.minutes}'` : played ? "FT" : showGameweek ? `GW${fixture.gameweek ?? "?"}` : "Kick-off"}
        </span>
        {played && xgFor ? (
          <Suspense fallback={null}>
            <CardXg fixture={xgFor} />
          </Suspense>
        ) : null}
      </div>
      <div className="flex min-w-0 items-center gap-2">
        {a ? <img src={a.badge} alt="" className="size-6 shrink-0" loading="lazy" /> : null}
        <span className={cn("truncate text-sm", awayWin ? "font-bold" : "font-medium", played && !awayWin && "text-foreground/70")}>
          <span className="hidden sm:inline">{a?.name}</span>
          <span className="sm:hidden">{a?.abbr}</span>
        </span>
      </div>
    </Link>
  );
}

async function CardXg({ fixture }: { fixture: Fixture }) {
  const xg = await getFixtureXg(fixture);
  if (!xg) return null;
  return (
    <span className="text-[10px] text-muted-foreground tabular" title="Expected goals (Opta via ESPN)">
      xG {xg.home.toFixed(1)}–{xg.away.toFixed(1)}
    </span>
  );
}
