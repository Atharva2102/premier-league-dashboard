import type { Metadata } from "next";
import { Flame, Snowflake, TrendingDown, TrendingUp } from "lucide-react";
import { SectionCard } from "@/components/section-card";
import { StatTile } from "@/components/stat-tile";
import { FormGrid } from "@/components/charts/form-grid";
import { FormPills } from "@/components/form-pills";
import { ClubHoverCard } from "@/components/tooltips/club-hover-card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { formRows, getSeasonContext } from "@/lib/data/view";
import { streaksFor } from "@/lib/data/derive/standings";
import { teamLiteMap, toStandingLite } from "@/lib/lite";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Form & Momentum" };

export default async function FormPage() {
  const { teams, fixtures, standings } = await getSeasonContext();
  const tl = teamLiteMap(teams);
  const { rows, gameweeks } = formRows(teams, fixtures, standings);
  const momentum = standings
    .map((s) => {
      const last = s.form.length ? s.form.reduce((a, r) => a + (r.result === "W" ? 3 : r.result === "D" ? 1 : 0), 0) / s.form.length : 0;
      return { s, lastPpg: last, delta: last - s.ppg, streaks: streaksFor(s.teamId, fixtures) };
    })
    .sort((a, b) => b.delta - a.delta || b.lastPpg - a.lastPpg);
  const hottest = momentum[0];
  const coldest = momentum[momentum.length - 1];
  const unbeaten = [...momentum].sort((a, b) => (b.streaks.current.find((x) => x.type === "unbeaten" || x.type === "W")?.length ?? 0) - (a.streaks.current.find((x) => x.type === "unbeaten" || x.type === "W")?.length ?? 0))[0];
  const unbeatenLen = unbeaten?.streaks.current.find((x) => x.type === "unbeaten")?.length ?? unbeaten?.streaks.current.find((x) => x.type === "W")?.length ?? 0;
  const winless = [...momentum].sort((a, b) => (b.streaks.current.find((x) => x.type === "winless" || x.type === "L")?.length ?? 0) - (a.streaks.current.find((x) => x.type === "winless" || x.type === "L")?.length ?? 0))[0];
  const winlessLen = winless?.streaks.current.find((x) => x.type === "winless")?.length ?? winless?.streaks.current.find((x) => x.type === "L")?.length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Hottest" value={hottest?.lastPpg ?? 0} decimals={2} suffix=" ppg" icon={<Flame />} glossary="form" delta={hottest ? { value: hottest.delta, label: "vs season", decimals: 2 } : null} caption={hottest ? `${tl[hottest.s.teamId]?.name} over the last ${hottest.s.form.length}` : "—"} href={hottest ? `/clubs/${tl[hottest.s.teamId]?.slug}` : undefined} accent={hottest ? tl[hottest.s.teamId]?.primary : undefined} media={hottest ? <img src={tl[hottest.s.teamId]?.badge} alt="" className="size-10" /> : null} />
        <StatTile label="Coldest" value={coldest?.lastPpg ?? 0} decimals={2} suffix=" ppg" icon={<Snowflake />} glossary="form" delta={coldest ? { value: coldest.delta, label: "vs season", decimals: 2 } : null} caption={coldest ? `${tl[coldest.s.teamId]?.name} over the last ${coldest.s.form.length}` : "—"} href={coldest ? `/clubs/${tl[coldest.s.teamId]?.slug}` : undefined} accent={coldest ? tl[coldest.s.teamId]?.primary : undefined} media={coldest ? <img src={tl[coldest.s.teamId]?.badge} alt="" className="size-10" /> : null} />
        <StatTile label="Longest unbeaten run" value={unbeatenLen} suffix=" matches" icon={<TrendingUp />} caption={unbeaten ? `${tl[unbeaten.s.teamId]?.name} · current run` : "—"} href={unbeaten ? `/clubs/${tl[unbeaten.s.teamId]?.slug}` : undefined} media={unbeaten ? <img src={tl[unbeaten.s.teamId]?.badge} alt="" className="size-10" /> : null} />
        <StatTile label="Longest winless run" value={winlessLen} suffix=" matches" icon={<TrendingDown />} caption={winless ? `${tl[winless.s.teamId]?.name} · current run` : "—"} href={winless ? `/clubs/${tl[winless.s.teamId]?.slug}` : undefined} media={winless ? <img src={tl[winless.s.teamId]?.badge} alt="" className="size-10" /> : null} />
      </div>

      <SectionCard title="Results heatmap" description="Every result by gameweek, ordered by league position. Hover a cell for the opponent and score.">
        <FormGrid rows={rows} teams={tl} gameweeks={gameweeks} />
      </SectionCard>

      <SectionCard title="Momentum" description="Points per game over the last five compared with the season average">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                <th className="py-2 text-left">Club</th>
                <th className="px-2 py-2 text-left">Last 5</th>
                <th className="px-2 py-2 text-right">
                  <StatTooltip glossary="form">Last-5 PPG</StatTooltip>
                </th>
                <th className="px-2 py-2 text-right">
                  <StatTooltip glossary="ppg">Season PPG</StatTooltip>
                </th>
                <th className="px-2 py-2 text-right">Δ</th>
                <th className="hidden px-2 py-2 text-left md:table-cell">Active runs</th>
              </tr>
            </thead>
            <tbody>
              {momentum.map(({ s, lastPpg, delta, streaks }) => {
                const t = tl[s.teamId];
                return (
                  <tr key={s.teamId} className="border-t border-border/60 hover:bg-muted/40">
                    <td className="py-2">
                      <span className="inline-flex items-center gap-2">
                        {t ? <img src={t.badge} alt="" className="size-5" /> : null}
                        {t ? (
                          <ClubHoverCard team={t} teams={tl} standing={toStandingLite(s)}>
                            {t.shortName}
                          </ClubHoverCard>
                        ) : null}
                        <span className="text-[10px] text-muted-foreground">{s.rank}</span>
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <FormPills form={s.form} teams={tl} />
                    </td>
                    <td className="px-2 py-2 text-right font-bold tabular">{lastPpg.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right text-muted-foreground tabular">{s.ppg.toFixed(2)}</td>
                    <td className={cn("px-2 py-2 text-right font-semibold tabular", delta > 0.15 && "text-win", delta < -0.15 && "text-loss")}>
                      {delta > 0 ? "+" : ""}
                      {delta.toFixed(2)}
                    </td>
                    <td className="hidden px-2 py-2 text-xs text-muted-foreground md:table-cell">
                      {streaks.current
                        .filter((x) => x.length >= 2)
                        .map((x) => `${x.length} ${x.type === "W" ? "wins" : x.type === "D" ? "draws" : x.type === "L" ? "defeats" : x.type === "unbeaten" ? "unbeaten" : x.type === "winless" ? "winless" : x.type === "scoring" ? "scoring" : "clean sheets"}`)
                        .join(" · ") || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
