"use client";

import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { glossary } from "@/lib/data/teams";
import { cn } from "@/lib/utils";

type Side = "top" | "bottom" | "left" | "right";

type Props = {
  glossary: string;
  children: React.ReactNode;
  className?: string;
  showIcon?: boolean;
  side?: Side;
};

const POPOVER_CLASS = "bg-popover text-popover-foreground ring-1 ring-foreground/10 [&>svg]:fill-popover [&>svg]:bg-popover";

/** Wraps a stat label with a tooltip explaining how it is defined and where it comes from. */
export function StatTooltip({ glossary: key, children, className, showIcon = false, side = "top" }: Props) {
  const entry = glossary(key);
  if (!entry) return <span className={className}>{children}</span>;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn(
              "inline-flex cursor-help items-center gap-1 underline decoration-dotted decoration-foreground/30 underline-offset-[3px]",
              className,
            )}
          />
        }
      >
        {children}
        {showIcon ? <Info className="size-3 opacity-60" /> : null}
      </TooltipTrigger>
      <TooltipContent side={side} className={cn("max-w-xs", POPOVER_CLASS)}>
        <div className="flex flex-col gap-1 py-1">
          <div className="text-xs font-bold">
            {entry.label}{" "}
            <span className="ml-1 rounded bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground">{entry.short}</span>
          </div>
          <p className="text-[11px] leading-snug text-foreground/80">{entry.definition}</p>
          <div className="text-[10px] text-muted-foreground">Source: {entry.source}</div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

/** Generic rich tooltip for arbitrary content (form pills, table cells, chart legends). */
export function RichTooltip({
  content,
  children,
  side = "top",
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: Side;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className={cn("inline-flex", className)} />}>{children}</TooltipTrigger>
      <TooltipContent side={side} className={POPOVER_CLASS}>
        {content}
      </TooltipContent>
    </Tooltip>
  );
}
