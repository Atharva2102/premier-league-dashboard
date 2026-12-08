# Premier League Dashboard

An unofficial Premier League analytics dashboard in the style of the [Formula 1 Dashboard](https://app.formula1dashboard.com/):
sidebar navigation, dark data-dense cards, evolution charts, player and club cards with real imagery, rich tooltips, an
tabbed match centre with Opta xG shot maps, momentum and line-ups on a pitch, and a photorealistic 3D fly-in onto every
stadium.

Live data, no API keys required: the official Fantasy Premier League feed for season statistics, and ESPN's public soccer
APIs for live scores, match events, box scores and per-shot Opta data. Scores refresh every 30 seconds while a match is in
play, and results land in the table as soon as the final whistle goes (not when FPL confirms bonus points a day later).

## Pages

| Route | What you get |
|---|---|
| `/` | Next kick-off countdown, headline tiles, mini league table, top scorers, auto-generated records feed |
| `/live` | Matchday scoreboard with live clocks, goal and card timeline, polling while matches are in play |
| `/fixtures`, `/fixtures/[id]` | Every gameweek, with xG on result cards. Tabbed match centre: **Overview** (team stats, xG, momentum chart, shot explorer, goal frame, xG race, timeline), **Stats** (~170 team stats with All / 1st half / 2nd half toggle and attacking zones), **Line-ups** (formations drawn on a pitch with photos, goals, cards and subs) |
| `/table` | Full table with home/away scopes, zones, form pills, position-evolution bump chart, points-evolution line |
| `/clubs`, `/clubs/[slug]` | Club cards; club pages open with a 3D stadium fly-in and orbit, then form, fixtures, key players, season shot map, set-piece takers, stadium card and full squad |
| `/players`, `/players/[id]` | Filterable grid of all registered players with current-season photos and shirt numbers; player pages with the next 8 fixtures coloured by FPL difficulty, gameweek history, season shot map and injury/suspension status |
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
- **Stats by half and attacking zones.** Built from ESPN's Opta play-by-play (`lib/data/derive/match-analysis.ts`). A
  stat is split by half only when the play-by-play count matches ESPN's official total for both sides, so the halves
  always add up. Attacking zones show where each side spent its time in the opponent's half (left, centre, right).
- **Momentum chart.** A minute-by-minute swing of pressure, weighted by how deep each side got and the xG of its shots.
  It is the dashboard's own estimate and labelled as such.
- **Line-ups on a pitch.** Starters are placed by their formation (4-2-3-1, 4-4-2, 3-5-2, …) on a horizontal pitch, or a
  vertical one on phones. Each player chip links to their page and can switch between match events, season goals and
  assists, FPL points and FPL price. Substitutes show when they came on.
- **Season shot maps** on player and club pages, built from every match this season, with filters by situation.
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
npm run test       # vitest: 51 tests for normalisers, derived stats, shots/xG, match analysis and colours, against recorded fixtures
```

Requires Node 20+. Nothing needs configuring to run it locally. Copy `.env.example` to `.env.local` to set the optional
variables:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public origin, used for canonical URLs, the sitemap and social cards. Set this before deploying. |
| `NEXT_PUBLIC_FEEDBACK_URL` | Shows a Feedback link in the sidebar. Hidden when empty. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Turns on the photorealistic 3D stadium fly-in and 3D stadiums map. A free Google Maps Demo Key works for testing; production needs a billed key with Maps JavaScript API and Map Tiles API enabled, restricted to the site's referrers. |

Never put a real key in `.env.example`, because that file is committed.

## Deploying

The site is set up for [Vercel](https://vercel.com)'s free Hobby plan, which supports Next.js 16 Cache Components with no
extra configuration:

1. Push to GitHub, then in Vercel choose **Add New → Project** and import the repository. Keep the detected Next.js
   settings.
2. Add `NEXT_PUBLIC_SITE_URL` set to the deployed address (for example `https://premier-league-dashboard.vercel.app`, or
   a custom domain). Do not import `.env.local`.
3. Deploy. Every push to `master` redeploys. `NEXT_PUBLIC_*` variables are baked in at build time, so redeploy after
   changing one.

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
| 10 | Tabbed match centre, stats by half, attacking zones, momentum, line-ups on a pitch, player fixture strip | Done |

Still to do:

- Switch from the Google Maps Demo Key to a billed, referrer-restricted key.
- License or replace the six owner-supplied stadium photos in `public/stadiums/` (credited "All rights reserved").
- Set `NEXT_PUBLIC_SITE_URL` on the host, run Lighthouse, and check the image-optimisation quota.

Known limits: about 36 players have no photo in either Premier League library and show a silhouette. ESPN and FPL both
credit Opta, but their per-match xG can differ slightly; leaderboards use FPL's figure and shot maps use ESPN's.

## Data and credits

- Season statistics, fixtures and players: Fantasy Premier League API (official Premier League data).
- Live scores, match events, box scores, line-ups, shots, xG/xGOT and team match stats: Opta data via ESPN's public APIs
  (`site.api.espn.com`, `sports.core.api.espn.com`). Stats by half, attacking zones and momentum are derived from
  ESPN's Opta play-by-play.
- Club crests, player photos and kits: Premier League / FPL CDN.
- Stadium photographs: Wikimedia Commons (credited with author and licence where shown), plus six press photos used
  locally only.
- 3D stadium imagery: Google Maps. Fallback satellite imagery: Esri, Maxar, Earthstar Geographics and the GIS User
  Community.

This is a non-commercial fan project. It is not affiliated with or endorsed by the Premier League, its clubs, ESPN,
Google or Esri. Club names, crests and kits are trademarks of their owners.
