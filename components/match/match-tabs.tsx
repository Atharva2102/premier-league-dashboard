"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type TabId = "overview" | "stats" | "lineups";
const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "stats", label: "Stats" },
  { id: "lineups", label: "Line-ups" },
];

/**
 * FotMob-style tabs for the match page. The open tab is kept in the URL hash (#stats, #lineups) so a link or a
 * reload opens the same view; panels stay mounted so switching back keeps filters and scroll state.
 */
export function MatchTabs({ overview, stats, lineups }: { overview: React.ReactNode; stats: React.ReactNode | null; lineups: React.ReactNode | null }) {
  const available = TABS.filter((t) => (t.id === "stats" ? stats : t.id === "lineups" ? lineups : overview));
  const [tab, setTab] = useState<TabId>("overview");

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1) as TabId;
      if (available.some((t) => t.id === h)) setTab(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (v: unknown) => {
    const next = v as TabId;
    setTab(next);
    window.history.replaceState(null, "", next === "overview" ? window.location.pathname + window.location.search : `#${next}`);
  };

  if (available.length === 1) return <>{overview}</>;
  return (
    <Tabs value={tab} onValueChange={change} className="gap-4">
      <TabsList variant="line" className="h-10 w-full justify-start gap-4 border-b border-border/60 px-1">
        {available.map((t) => (
          <TabsTrigger key={t.id} value={t.id} className="h-full max-w-fit flex-none px-1 text-sm font-bold">
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview" keepMounted>
        {overview}
      </TabsContent>
      {stats ? (
        <TabsContent value="stats" keepMounted>
          {stats}
        </TabsContent>
      ) : null}
      {lineups ? (
        <TabsContent value="lineups" keepMounted>
          {lineups}
        </TabsContent>
      ) : null}
    </Tabs>
  );
}
