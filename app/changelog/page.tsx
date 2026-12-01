import type { Metadata } from "next";
import { SectionCard } from "@/components/section-card";

export const metadata: Metadata = { title: "Changelog" };

const ENTRIES = [
  {
    version: "0.5.0",
    date: "19 November 2026",
    items: [
      "Picking a ground from the cards on the Stadiums page scrolls back up to the map and then flies in.",
      "Player Stats: an arrow beside the stat column switches the leaderboard between highest and lowest first.",
      "Club Stats: every column of both tables can be sorted with its arrow, and each chart can flip between highest and lowest 10.",
      "New aerial photos for Craven Cottage, MKM Stadium, Hill Dickinson Stadium, the CBS Arena, the Gtech and the Vitality.",
    ],
  },
  {
    version: "0.4.0",
    date: "17 November 2026",
    items: [
      "Player photos now come from this season's photo library: current kits, and far fewer missing pictures.",
      "The stadium photo on the Stadiums page no longer drifts while it loads; it fades in and stays put.",
      "Smoother stadium fly-in: starts closer, waits for the imagery, and tilts less so stands stay sharp.",
    ],
  },
  {
    version: "0.3.0",
    date: "17 November 2026",
    items: [
      "Every club and player page now has its own share card with badge or photo and headline numbers.",
      "Player photos are served resized and compressed: the Players page downloads about 95% less.",
      "Rivalry histories fact-checked, with ten corrections to facts and wording.",
      "Missing player photos on club pages now show the silhouette instead of a broken image.",
    ],
  },
  {
    version: "0.2.0",
    date: "17 November 2026",
    items: [
      "Shirt numbers on player cards, player pages and hover cards, joined in from ESPN's club rosters.",
      "Cards on the Clubs, Players, Rivalries and squad grids now ease into place as they scroll into view (fade only if you prefer reduced motion).",
      "Share cards, app icons, a web manifest, robots.txt and a sitemap covering every club, rivalry and active player.",
    ],
  },
  {
    version: "0.1.0",
    date: "16 November 2026",
    items: [
      "First release: Home, Live Scores, Fixtures & Results with match sheets, League Table with position and points evolution charts.",
      "Clubs with an aerial satellite fly-in onto every ground, squads, form, home/away splits and set-piece takers.",
      "Players grid with filters, player pages with gameweek-by-gameweek history.",
      "Player and club leaderboards, head-to-head comparison with radar, rivalries & derbies, stadium explorer, form heatmap.",
      "Interactive tooltips: stat definitions, player and club hover cards, chart tooltips.",
      "Data from the official Fantasy Premier League API and ESPN's public soccer API, refreshed every 30 seconds while matches are live.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {ENTRIES.map((e) => (
        <SectionCard key={e.version} title={`v${e.version}`} description={e.date}>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground/85">
            {e.items.map((i, k) => (
              <li key={k}>{i}</li>
            ))}
          </ul>
        </SectionCard>
      ))}
    </div>
  );
}
