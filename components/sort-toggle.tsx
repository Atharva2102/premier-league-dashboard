"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SortDir = "asc" | "desc";

/**
 * Small arrow button for sorting. `dir` is the current direction when this control is active;
 * when `active` is false a faint two-way arrow is shown and clicking it activates the column.
 */
export function SortToggle({ dir, onToggle, active = true, label, className }: { dir: SortDir; onToggle: () => void; active?: boolean; label: string; className?: string }) {
  const Icon = !active ? ArrowUpDown : dir === "desc" ? ArrowDown : ArrowUp;
  const state = !active ? `Sort by ${label}` : dir === "desc" ? `${label}: highest first. Switch to lowest first` : `${label}: lowest first. Switch to highest first`;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={state}
      title={state}
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        active ? "text-foreground" : "text-muted-foreground/60",
        className,
      )}
    >
      <Icon className="size-3.5" />
    </button>
  );
}

/** Column sort state: clicking the active column flips direction, clicking a new one starts at its default. */
export function nextSort<K extends string>(current: { key: K; dir: SortDir }, key: K, defaultDir: SortDir = "desc"): { key: K; dir: SortDir } {
  if (current.key === key) return { key, dir: current.dir === "desc" ? "asc" : "desc" };
  return { key, dir: defaultDir };
}
