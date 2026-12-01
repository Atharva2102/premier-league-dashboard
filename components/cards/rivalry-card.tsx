import Link from "next/link";
import { Flame, Swords } from "lucide-react";
import type { Rivalry } from "@/lib/data/types";
import type { TeamLite } from "@/lib/lite";
import { cn } from "@/lib/utils";

export type RivalrySeason = { aWins: number; bWins: number; draws: number; played: number; next: string | null };

/** Derby card: two crests clashing, heat meter, tagline, this-season record. */
export function RivalryCard({ rivalry, a, b, season, href }: { rivalry: Rivalry; a: TeamLite; b: TeamLite; season: RivalrySeason; href: string }) {
  return (
    <Link
      href={href}
      className="group relative block overflow-hidden rounded-xl ring-1 ring-border/70 transition-all hover:-translate-y-0.5 hover:ring-foreground/30"
      style={{
        background: `linear-gradient(100deg, color-mix(in oklab, ${a.primary} 45%, var(--card)) 0%, var(--card) 50%, color-mix(in oklab, ${b.primary} 45%, var(--card)) 100%)`,
      }}
    >
      <div className="relative flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1" aria-label={`Heat ${rivalry.heat} of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Flame key={i} className={cn("size-3.5", i < rivalry.heat ? "fill-pl-pink text-pl-pink" : "text-foreground/25")} />
            ))}
          </div>
          <span className="text-[10px] font-semibold tracking-wide text-foreground/60 uppercase">Since {rivalry.since}</span>
        </div>
        <div className="flex items-center justify-center gap-6">
          <img src={a.badge} alt={a.name} className="size-16 drop-shadow-lg transition-transform duration-500 group-hover:-translate-x-1 group-hover:scale-105" />
          <span className="flex size-9 items-center justify-center rounded-full bg-background/70 ring-1 ring-border backdrop-blur">
            <Swords className="size-4" />
          </span>
          <img src={b.badge} alt={b.name} className="size-16 drop-shadow-lg transition-transform duration-500 group-hover:translate-x-1 group-hover:scale-105" />
        </div>
        <div className="text-center">
          <div className="text-lg font-extrabold tracking-tight">{rivalry.name}</div>
          <div className="text-xs text-foreground/70">{rivalry.tagline}</div>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-background/60 p-2 text-center text-xs backdrop-blur">
          <div>
            <div className="text-[10px] text-muted-foreground">{a.abbr} wins</div>
            <div className="font-bold tabular">{season.aWins}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">Draws</div>
            <div className="font-bold tabular">{season.draws}</div>
          </div>
          <div>
            <div className="text-[10px] text-muted-foreground">{b.abbr} wins</div>
            <div className="font-bold tabular">{season.bWins}</div>
          </div>
        </div>
        <div className="text-center text-[11px] text-muted-foreground">
          {season.next ? `Next meeting: ${season.next}` : season.played ? "Both meetings played this season" : "No meetings this season yet"}
        </div>
      </div>
    </Link>
  );
}
