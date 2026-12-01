import type { Metadata } from "next";
import { SectionCard } from "@/components/section-card";

export const metadata: Metadata = { title: "Legals" };

export default function LegalsPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-4 text-sm leading-relaxed text-foreground/85">
      <SectionCard title="Unofficial fan project">
        <p>
          This dashboard is an independent, non-commercial fan project. It is not affiliated with, endorsed by or connected to the Premier League, any of its
          member clubs, the Football Association, ESPN or Esri. “Premier League” and the club names, crests and kits shown are trademarks and copyrighted works of
          their respective owners and are used here only to identify the competition and the clubs.
        </p>
      </SectionCard>
      <SectionCard title="Data sources">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Player, club, fixture and expected-goals data: the official Fantasy Premier League API (<code>fantasy.premierleague.com/api</code>). Season statistics are
            the Premier League&apos;s own figures as published through that feed.
          </li>
          <li>Live scores, match events, box scores and line-ups: ESPN&apos;s public soccer API (<code>site.api.espn.com</code>).</li>
          <li>
            Shot maps, per-shot expected goals (xG, xGOT) and full match statistics: Opta data via ESPN&apos;s public APIs (<code>site.api.espn.com</code>,{" "}
            <code>sports.core.api.espn.com</code>). If ESPN has no xG for a match, shots fall back to this site&apos;s own estimate, labelled &quot;estimated xG&quot;.
          </li>
          <li>Club crests, player photos and kits: Premier League / FPL content delivery network.</li>
          <li>Stadium photographs: Wikimedia Commons, each shown with its author and licence; Craven Cottage, MKM Stadium, Hill Dickinson Stadium, Coventry Building Society Arena, Gtech Community Stadium and Vitality Stadium are third-party press photographs (IMAGO and others), all rights reserved by their owners. Descriptions and coordinates: Wikipedia.</li>
          <li>3D stadium imagery: Google Maps (photorealistic 3D, with Google&apos;s attribution shown on each map). Fallback satellite imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics and the GIS User Community).</li>
          <li>Rivalry histories are editorial summaries written for this site; match dates, scores and facts were reviewed in November 2026, but they are not an official record.</li>
        </ul>
      </SectionCard>
      <SectionCard title="Accuracy">
        <p>
          Figures are refreshed automatically (every 30 seconds while a match is in play, every few minutes otherwise) but may lag the official sources or contain
          upstream errors. Derived metrics such as league position, form, streaks and records are calculated on this site from completed fixtures and can differ
          from official tables during matches or when results are provisional.
        </p>
      </SectionCard>
      <SectionCard title="Privacy">
        <p>No accounts, no cookies beyond the sidebar and theme preference, and no analytics are used by this site.</p>
      </SectionCard>
    </div>
  );
}
