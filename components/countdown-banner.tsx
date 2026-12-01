"use client";

import Link from "next/link";
import NumberFlow from "@number-flow/react";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), mins: Math.floor((s % 3600) / 60), secs: s % 60 };
}

/** F1 "R21 Las Vegas" style red card with a live DD:HH:MM:SS countdown to the next kick-off. */
export function CountdownBanner({
  kickoff,
  tag,
  title,
  subtitle,
  href,
  className,
}: {
  kickoff: string | null;
  tag: string;
  title: string;
  subtitle?: string;
  href?: string;
  className?: string;
}) {
  const target = kickoff ? Date.parse(kickoff) : null;
  const now = useNow(1000);
  const remaining = target !== null && now !== null ? target - now : null;
  const p = parts(remaining ?? 0);
  const started = remaining !== null && remaining <= 0;
  const body = (
    <div
      className={cn(
        "relative flex h-full flex-col justify-between gap-4 overflow-hidden rounded-xl p-4 text-white ring-1 ring-white/10",
        "bg-[linear-gradient(135deg,#e90052_0%,#9c0a4a_55%,#37003c_100%)]",
        href && "transition-transform hover:-translate-y-0.5",
        className,
      )}
    >
      <div className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-white/10 blur-2xl" />
      <div className="flex items-center gap-2">
        <span className="rounded border border-white/40 px-1.5 py-0.5 text-[10px] font-bold tracking-wide">{tag}</span>
        <span className="truncate text-sm font-semibold">{title}</span>
      </div>
      {started ? (
        <div className="text-lg font-extrabold">Kick-off reached</div>
      ) : (
        <div className="flex items-end gap-4">
          {(
            [
              ["days", p.days],
              ["hrs", p.hours],
              ["mins", p.mins],
              ["sec", p.secs],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex flex-col items-center">
              <NumberFlow value={value} format={{ minimumIntegerDigits: 2 }} className="text-3xl font-black leading-none tabular" />
              <span className="mt-1 text-[10px] font-bold tracking-widest uppercase opacity-85">{label}</span>
            </div>
          ))}
        </div>
      )}
      {subtitle ? <div className="truncate text-xs opacity-90">{subtitle}</div> : null}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
