"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import { pageTitleFor } from "@/lib/nav";
import { SEASON_LABEL } from "@/lib/constants";

function PageTitle() {
  const pathname = usePathname();
  return <span className="truncate text-sm font-semibold">{pageTitleFor(pathname)}</span>;
}

export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border/60 bg-background/80 px-3 backdrop-blur-md md:px-5">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 h-5!" />
      <React.Suspense fallback={<span className="truncate text-sm font-semibold">Premier League</span>}>
        <PageTitle />
      </React.Suspense>
      <div className="ml-auto flex items-center gap-1.5">
        <div className="hidden items-center gap-1.5 rounded-md border border-border/70 bg-card/60 px-2 py-1 text-xs sm:flex">
          <CalendarDays className="size-3.5 text-muted-foreground" />
          <span className="font-medium">Season</span>
          <span className="rounded bg-muted px-1.5 py-0.5 font-semibold tabular">{SEASON_LABEL}</span>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
