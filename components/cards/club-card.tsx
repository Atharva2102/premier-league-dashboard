import Link from "next/link";
import { FormPills } from "@/components/form-pills";
import type { StandingLite, TeamLite, TeamLiteMap } from "@/lib/lite";
import { ordinal } from "@/lib/format";

/** F1 "Teams" card: tinted gradient, giant badge watermark, kit, two headline numbers. */
export function ClubCard({ team, standing, teams }: { team: TeamLite; standing: StandingLite | null; teams: TeamLiteMap }) {
  return (
    <Link
      href={`/clubs/${team.slug}`}
      className="group relative block overflow-hidden rounded-xl ring-1 ring-border/70 transition-all hover:-translate-y-0.5 hover:ring-foreground/30"
      style={{
        background: `linear-gradient(135deg, color-mix(in oklab, ${team.primary} 55%, var(--card)) 0%, color-mix(in oklab, ${team.primary} 18%, var(--card)) 55%, var(--card) 100%)`,
      }}
    >
      <img
        src={team.badge}
        alt=""
        aria-hidden
        className="pointer-events-none absolute -right-6 -bottom-8 size-44 opacity-[0.14] transition-transform duration-500 group-hover:scale-110 group-hover:opacity-20"
      />
      <div className="relative flex h-full flex-col justify-between gap-6 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-lg font-extrabold tracking-tight">{team.name}</div>
            <div className="truncate text-xs text-foreground/70">{team.nickname}</div>
          </div>
          <img src={team.badge} alt="" className="size-10 shrink-0 drop-shadow" />
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-[10px] font-semibold tracking-wide text-foreground/60 uppercase">Pos</div>
              <div className="text-xl font-extrabold tabular">{standing ? ordinal(standing.rank) : "—"}</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold tracking-wide text-foreground/60 uppercase">Pts</div>
              <div className="text-xl font-extrabold tabular">{standing?.points ?? "—"}</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold tracking-wide text-foreground/60 uppercase">GD</div>
              <div className="text-xl font-extrabold tabular">
                {standing ? `${standing.gd > 0 ? "+" : ""}${standing.gd}` : "—"}
              </div>
            </div>
          </div>
          <img src={team.kit} alt={`${team.name} kit`} className="size-16 drop-shadow-lg" loading="lazy" />
        </div>
        {standing ? <FormPills form={standing.form} teams={teams} /> : null}
      </div>
    </Link>
  );
}
