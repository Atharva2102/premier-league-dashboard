# Premier League Dashboard

An unofficial Premier League analytics dashboard in the style of the [Formula 1 Dashboard](https://app.formula1dashboard.com/):
sidebar navigation, dark data-dense cards, evolution charts, player and club cards with real imagery, rich tooltips, an
ESPN-style match centre with Opta xG shot maps, and a photorealistic 3D fly-in onto every stadium.

Live data, no API keys required: the official Fantasy Premier League feed for season statistics, and ESPN's public soccer
APIs for live scores, match events, box scores and per-shot Opta data. Scores refresh every 30 seconds while a match is in
play, and results land in the table as soon as the final whistle goes (not when FPL confirms bonus points a day later).

## Pages

| Route | What you get |
|---|---|
| `/` | Next kick-off countdown, headline tiles, mini league table, top scorers, auto-generated records feed |
| `/live` | Matchday scoreboard with live clocks, goal and card timeline, polling while matches are in play |
| `/fixtures`, `/fixtures/[id]` | Every gameweek, with xG on result cards. Match centre: Opta xG and xGOT, shot explorer, goal frame, xG race, ~170 team stats in grouped tables, line-ups, formations, officials |
| `/table` | Full table with home/away scopes, zones, form pills, position-evolution bump chart, points-evolution line |
| `/clubs`, `/clubs/[slug]` | Club cards; club pages open with a 3D stadium fly-in and orbit, then form, fixtures, key players, season shot map, set-piece takers, stadium card and full squad |
| `/players`, `/players/[id]` | Filterable grid of all registered players with current-season photos and shirt numbers; player pages with gameweek history, season shot map and injury/suspension status |
| `/stats/players` | 26 sortable leaderboards (goals, xG, clean sheets, cards, tackles, bonus, …) plus set-piece takers for every club |
| `/stats/clubs` | Attack, defence, discipline, possession, shots and attendance by club; every chart and table column sortable |
| `/head-to-head` | Compare any two clubs: metric bars, radar, this season's meetings |
| `/rivalries`, `/rivalries/[id]` | Eleven fact-checked derbies with history, defining matches and this season's results |
| `/stadiums` | 3D map of all 20 grounds with crest pins, aerial photos, capacities and a fly-in on click |
| `/form` | Results heatmap and momentum table |
| `/changelog`, `/legals` | Release notes and data/image credits |

Hover any stat label for its definition and source; hover any player or club name for a summary card. Every club and
player page has its own social share card.

## Highlights

- **Match centre with official xG.** Every shot comes from ESPN's core API with Opta xG, xGOT, distance, situation, body
  part and goal-mouth position. The shot explorer filters by period, player and outcome, can size markers by xG, and
  steps through shots one by one. If ESPN has no xG for a match, the dashboard falls back to its own logistic-regression
  model (`lib/data/derive/xg.ts`, fitted by `scripts/fit-xg.mjs`), clearly labelled as an estimate.
- **Season shot maps** on player and club pages, built from every match this season.
- **3D stadium fly-ins.** With a Google Maps key, club pages sweep in from a wide shot onto the ground and orbit it,
  with the club crest floating above the stand. Without a key, a keyless Esri satellite fly-in is used instead.
- **Accessible team colours.** When two clubs' colours clash in a chart, the away colour is swapped. Every pairing is
  checked for perceptual difference, colour-blind safety and contrast in both light and dark themes
  (`lib/colors.ts`, guarded by `tests/colors.test.ts`).
- **Current imagery.** Player headshots come from the Premier League's 2025 photo library (current kits) with fallbacks
  down to a silhouette, served through the Next image optimiser. Stadium photos are consistent aerial shots.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build (prerenders against live data)
npm run start
npm run lint
npm run typecheck  # next typegen + tsc
npm run test       # vitest: 43 tests for normalisers, derived stats, shots/xG and colours, against recorded fixtures
```

Requires Node 20+. Nothing needs configuring to run it locally. Copy `.env.example` to `.env.local` to set the optional
variables:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public origin, used for canonical URLs, the sitemap and social cards. Set this before deploying. |
| `NEXT_PUBLIC_FEEDBACK_URL` | Shows a Feedback link in the sidebar. Hidden when empty. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Turns on the photorealistic 3D stadium fly-in and 3D stadiums map. A free Google Maps Demo Key works for testing; production needs a billed key with Maps JavaScript API and Map Tiles API enabled, restricted to the site's referrers. |

Never put a real key in `.env.example`, because that file is committed.

## Stack

Next.js 16 (App Router, Turbopack, Cache Components), React 19, TypeScript, Tailwind CSS v4, shadcn/ui on Base UI, Nivo
charts, NumberFlow, motion, Google Maps 3D with MapLibre GL + Esri World Imagery as the keyless fallback, TanStack Query
for live polling, zod for upstream validation and vitest for tests.

Caching uses `cacheLife` profiles matched to how quickly data changes: `live` (30 s) while a match is in play, then
`results`, `stats`, `settled`, and `archive` for matches that finished more than 30 hours ago.

See [BUILD_NOTES.md](./BUILD_NOTES.md) for the full progress log, data source details, caching policy, file map and
known gotchas.

## Status

| Phase | Scope | Status |
|---|---|---|
| 0-5 | Scaffold, data layer, every page in the original plan, verification | Done |
| 6 | Shirt numbers, card motion, SEO/metadata, env config | Done |
| 7 | Rivalry fact-check, share cards, performance pass (`/players` from ~7.3 MB to 0.3 MB) | Done |
| 8 | Owner feedback: player photos, stadium photos, Google 3D fly-in, club hero, sortable stats | Done |
| 9 | Shot maps and Opta xG, ESPN-style match centre, season shot maps, xG on result cards | Done |

Still to do before a public deploy:

- Switch from the Google Maps Demo Key to a billed, referrer-restricted key.
- License or replace the six owner-supplied stadium photos in `public/stadiums/` (credited "All rights reserved").
- Set `NEXT_PUBLIC_SITE_URL`, run Lighthouse, and check the image-optimisation quota on the host.
- Commit the work: everything since the Create Next App commit is uncommitted. Keep `.env.local` out of git.

Known limits: about 36 players have no photo in either Premier League library and show a silhouette. ESPN and FPL both
credit Opta, but their per-match xG can differ slightly; leaderboards use FPL's figure and shot maps use ESPN's.

## Data and credits

- Season statistics, fixtures and players: Fantasy Premier League API (official Premier League data).
- Live scores, match events, box scores, line-ups, shots, xG/xGOT and team match stats: Opta data via ESPN's public APIs
  (`site.api.espn.com`, `sports.core.api.espn.com`).
- Club crests, player photos and kits: Premier League / FPL CDN.
- Stadium photographs: Wikimedia Commons (credited with author and licence where shown), plus six press photos used
  locally only.
- 3D stadium imagery: Google Maps. Fallback satellite imagery: Esri, Maxar, Earthstar Geographics and the GIS User
  Community.

This is a non-commercial fan project. It is not affiliated with or endorsed by the Premier League, its clubs, ESPN,
Google or Esri. Club names, crests and kits are trademarks of their owners.
