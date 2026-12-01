"use client";

import { useRouter } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { TeamLite } from "@/lib/lite";

function ClubPicker({ clubs, value, onChange, exclude }: { clubs: TeamLite[]; value: string; onChange: (v: string) => void; exclude: string }) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger className="min-w-52">
        <SelectValue>{(v: string) => clubs.find((c) => c.slug === v)?.name ?? v}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {clubs.map((c) => (
          <SelectItem key={c.slug} value={c.slug} disabled={c.slug === exclude}>
            <img src={c.badge} alt="" className="size-4" /> {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function H2HPicker({ clubs, a, b }: { clubs: TeamLite[]; a: string; b: string }) {
  const router = useRouter();
  const go = (na: string, nb: string) => router.push(`/head-to-head?a=${na}&b=${nb}`);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ClubPicker clubs={clubs} value={a} onChange={(v) => go(v, b)} exclude={b} />
      <Button variant="outline" size="icon-sm" aria-label="Swap clubs" onClick={() => go(b, a)}>
        <ArrowLeftRight />
      </Button>
      <ClubPicker clubs={clubs} value={b} onChange={(v) => go(a, v)} exclude={a} />
    </div>
  );
}
