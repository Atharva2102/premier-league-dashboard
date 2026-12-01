"use client";

import { cn } from "@/lib/utils";

/** Dark glass card used by every custom Nivo tooltip. */
export function ChartTooltip({
  title,
  subtitle,
  rows,
  badge,
  color,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  rows?: { label: React.ReactNode; value: React.ReactNode; muted?: boolean }[];
  badge?: string;
  color?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-w-40 rounded-lg bg-popover/95 p-2.5 text-xs text-popover-foreground shadow-xl ring-1 ring-foreground/10 backdrop-blur-md",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        {badge ? <img src={badge} alt="" className="size-5" /> : color ? <span className="size-2.5 rounded-full" style={{ background: color }} /> : null}
        <div className="min-w-0">
          <div className="truncate font-bold">{title}</div>
          {subtitle ? <div className="truncate text-[10px] text-muted-foreground">{subtitle}</div> : null}
        </div>
      </div>
      {rows?.length ? (
        <div className="mt-1.5 space-y-0.5 border-t border-border/60 pt-1.5">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <span className={cn("text-muted-foreground", r.muted && "opacity-70")}>{r.label}</span>
              <span className="font-semibold tabular">{r.value}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
