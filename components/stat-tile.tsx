"use client";

import * as React from "react";
import Link from "next/link";
import NumberFlow from "@number-flow/react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatTooltip } from "@/components/tooltips/stat-tooltip";
import { cn } from "@/lib/utils";

type Props = {
  label: React.ReactNode;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  caption?: React.ReactNode;
  delta?: { value: number; label?: string; decimals?: number; invert?: boolean } | null;
  /** An icon element (e.g. `<Trophy />`), so server components can pass it across the client boundary. */
  icon?: React.ReactNode;
  glossary?: string;
  href?: string;
  media?: React.ReactNode;
  accent?: string;
  className?: string;
};

/** Headline number with an animated counter and optional delta pill (F1 "Total PU Elements Used" style). */
export function StatTile({
  label,
  value,
  decimals = 0,
  prefix,
  suffix,
  caption,
  delta,
  icon,
  glossary,
  href,
  media,
  accent,
  className,
}: Props) {
  const good = delta ? (delta.invert ? delta.value < 0 : delta.value > 0) : false;
  const bad = delta ? (delta.invert ? delta.value > 0 : delta.value < 0) : false;
  const body = (
    <Card
      size="sm"
      className={cn(
        "glass relative h-full justify-between gap-2 overflow-hidden ring-border/70 transition-colors",
        href && "hover:ring-foreground/25",
        className,
      )}
    >
      {accent ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            background: `radial-gradient(420px 160px at 0% 0%, color-mix(in oklab, ${accent} 45%, transparent), transparent 70%)`,
          }}
        />
      ) : null}
      <div className="relative flex items-start justify-between gap-2 px-3">
        <div className="text-[13px] font-semibold text-foreground/90">
          {glossary ? <StatTooltip glossary={glossary}>{label}</StatTooltip> : label}
        </div>
        {icon ? (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted/70 text-muted-foreground [&_svg]:size-3.5">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="relative flex items-end justify-between gap-3 px-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <NumberFlow
              value={value}
              prefix={prefix}
              suffix={suffix}
              format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
              className="text-2xl font-extrabold tracking-tight tabular"
            />
            {delta ? (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular",
                  good && "bg-win/15 text-win",
                  bad && "bg-loss/15 text-loss",
                  !good && !bad && "bg-muted text-muted-foreground",
                )}
              >
                {good ? <TrendingUp className="size-3" /> : bad ? <TrendingDown className="size-3" /> : null}
                {delta.value > 0 ? "+" : ""}
                {delta.value.toFixed(delta.decimals ?? 0)}
                {delta.label ? ` ${delta.label}` : ""}
              </span>
            ) : null}
          </div>
          {caption ? <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{caption}</div> : null}
        </div>
        {media ? <div className="shrink-0">{media}</div> : null}
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
