import type { MatchEvent } from "@/lib/data/types";
import type { TeamLiteMap } from "@/lib/lite";
import { cn } from "@/lib/utils";

function Icon({ type }: { type: MatchEvent["type"] }) {
  switch (type) {
    case "goal":
    case "penalty":
      return <span className="text-base leading-none">⚽</span>;
    case "own-goal":
      return <span className="text-base leading-none text-loss">⚽</span>;
    case "penalty-missed":
      return <span className="text-sm leading-none">❌</span>;
    case "yellow":
      return <span className="inline-block h-3.5 w-2.5 rounded-[2px] bg-pl-yellow" />;
    case "red":
      return <span className="inline-block h-3.5 w-2.5 rounded-[2px] bg-loss" />;
    case "second-yellow":
      return (
        <span className="relative inline-block h-3.5 w-3">
          <span className="absolute left-0 h-3.5 w-2.5 rounded-[2px] bg-pl-yellow" />
          <span className="absolute left-1 h-3.5 w-2.5 rounded-[2px] bg-loss" />
        </span>
      );
    case "var":
      return <span className="rounded bg-muted px-1 text-[9px] font-bold">VAR</span>;
    default:
      return <span className="size-2 rounded-full bg-muted-foreground" />;
  }
}

const LABEL: Record<MatchEvent["type"], string> = {
  goal: "Goal",
  penalty: "Penalty scored",
  "own-goal": "Own goal",
  "penalty-missed": "Penalty missed",
  yellow: "Yellow card",
  red: "Red card",
  "second-yellow": "Second yellow",
  var: "VAR",
  other: "",
};

/** Two-sided timeline: home events on the left, away on the right, in minute order. */
export function EventTimeline({ events, homeId, teams }: { events: MatchEvent[]; homeId: number; teams: TeamLiteMap }) {
  if (!events.length) return <p className="text-sm text-muted-foreground">No key events yet.</p>;
  return (
    <ol className="relative flex flex-col gap-1.5 before:absolute before:top-0 before:bottom-0 before:left-1/2 before:w-px before:bg-border">
      {events.map((e, i) => {
        const isHome = e.teamId === homeId;
        const t = e.teamId !== null ? teams[e.teamId] : undefined;
        return (
          <li key={i} className={cn("grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs", e.type === "goal" || e.type === "penalty" ? "font-semibold" : "")}>
            <div className={cn("flex items-center gap-2", isHome ? "justify-end text-right" : "invisible")}>
              <span>
                <span>{e.player?.name ?? LABEL[e.type]}</span>
                {e.assist ? <span className="block text-[10px] font-normal text-muted-foreground">assist {e.assist.name}</span> : null}
                {e.type !== "goal" && e.player ? <span className="block text-[10px] font-normal text-muted-foreground">{LABEL[e.type]}</span> : null}
              </span>
              <Icon type={e.type} />
              {t ? <img src={t.badge} alt="" className="size-4" /> : null}
            </div>
            <span className="z-10 min-w-10 rounded-full bg-muted px-1.5 py-0.5 text-center text-[10px] font-bold tabular">{e.minute || "—"}</span>
            <div className={cn("flex items-center gap-2", !isHome ? "justify-start" : "invisible")}>
              {t ? <img src={t.badge} alt="" className="size-4" /> : null}
              <Icon type={e.type} />
              <span>
                <span>{e.player?.name ?? LABEL[e.type]}</span>
                {e.assist ? <span className="block text-[10px] font-normal text-muted-foreground">assist {e.assist.name}</span> : null}
                {e.type !== "goal" && e.player ? <span className="block text-[10px] font-normal text-muted-foreground">{LABEL[e.type]}</span> : null}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
