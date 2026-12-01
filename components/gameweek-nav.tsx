"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function GameweekNav({ gameweek, total, basePath, labels }: { gameweek: number; total: number; basePath: string; labels?: Record<number, string> }) {
  const router = useRouter();
  const href = (gw: number) => `${basePath}?gw=${gw}`;
  return (
    <div className="flex items-center gap-1.5">
      <Button variant="outline" size="icon-sm" disabled={gameweek <= 1} nativeButton={false} render={<Link href={href(gameweek - 1)} aria-label="Previous gameweek" />}>
        <ChevronLeft />
      </Button>
      <Select value={String(gameweek)} onValueChange={(v) => v && router.push(href(Number(v)))}>
        <SelectTrigger size="sm" className="min-w-36">
          <SelectValue>{(v: string) => `Gameweek ${v}`}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Array.from({ length: total }, (_, i) => i + 1).map((gw) => (
            <SelectItem key={gw} value={String(gw)}>
              Gameweek {gw}
              {labels?.[gw] ? <span className="text-[10px] text-muted-foreground">{labels[gw]}</span> : null}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="outline" size="icon-sm" disabled={gameweek >= total} nativeButton={false} render={<Link href={href(gameweek + 1)} aria-label="Next gameweek" />}>
        <ChevronRight />
      </Button>
    </div>
  );
}
