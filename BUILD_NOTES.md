# Premier League Dashboard — Build Notes

Master reference for the state of the build. Read this first when resuming work.
Last updated: 7 December 2026 (Phase 10, owner feedback round of 5-7 Dec). Season in the data: 2026/27, Gameweek 14 complete, GW15 next.

**Where things stand:** every page in the original plan is built and working (Phases 0-7). Phase 8 is the owner's
first round of feedback: the stadium photo and player photo fixes are done; the Google 3D stadium fly-in is built
but parked until the owner adds an API key. Nothing has been committed to git yet. Next steps are in §6.

---

## 1. What this is

An unofficial Premier League analytics dashboard modelled on https://app.formula1dashboard.com/ (left sidebar
navigation, dark data-dense cards, evolution charts, player/club cards with imagery, rich tooltips).
Original brief from the owner:

1. Fresh data with no manual updates (live scores, standings, player stats).
2. Premier League colour scheme; sidebar navigation exactly like the F1 dashboard; tabs for standings, player
   stats (scorers, set-piece takers, cards, etc.); player photos, club badges, kits, stadium images; an aerial
   "zoom into the stadium" intro like the Premier League TV intros.
3. Interactive, detailed tooltips on metrics.
4. A head-to-head / rivalries and derbies section.
5. Dissect the F1 dashboard's tech stack and mirror it.

The full original plan (research, API verification, information architecture) lives at
`C:\Users\athpa\.claude\plans\i-need-you-to-precious-bird.md`. This file supersedes it for build status.

---

## 2. Tech stack (mirrors the F1 dashboard)

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 16.4 App Router, Turbopack, React 19.3, TypeScript strict | `cacheComponents: true` and `partialPrefetching: true` in `next.config.ts` |
| Styling | Tailwind CSS v4 + shadcn (base-nova style on `@base-ui/react`) | Components in `components/ui/`. shadcn here uses `render={<Link/>}` instead of `asChild`. |
| Charts | Nivo 0.99 (`@nivo/bump`, `line`, `bar`, `radar`, `heatmap`) | Custom tooltips, theme in `components/charts/theme.ts` |
| Motion / polish | `@number-flow/react` counters, `lucide-react` icons, `next-themes`, `tw-animate-css`, `motion` | `components/reveal.tsx` staggers card grids; `MotionConfig reducedMotion="user"` in providers |
| Maps | `maplibre-gl` + `react-map-gl/maplibre` with Esri World Imagery raster tiles | No API key needed; attribution rendered. Optional Google 3D Maps path when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set |
| Client data | TanStack Query (live-score polling only) | Everything else is server components |
| Validation | `zod` v4 schemas per upstream response | `lib/data/schemas/` |
| Tests | `vitest` — 26 tests in `tests/normalize.test.ts`, `tests/derive.test.ts` and `tests/shirt-numbers.test.ts` | Run against recorded fixtures in `tests/fixtures/` |

Scripts: `npm run dev`, `npm run build`, `npm run lint`. Type check: `npx tsc --noEmit -p tsconfig.json`
(run `npx next typegen` first after adding routes or changing `cacheLife` profiles so `.next/types` is fresh).

---

## 3. Data sources (all keyless unless marked optional; verified live 16-17 Nov 2026)

### Fantasy Premier League API (official Premier League data)
- `GET https://fantasy.premierleague.com/api/bootstrap-static/` — 20 teams, 672 players, 38 gameweeks.
  Per player: goals, assists, clean sheets, cards, saves, bonus/BPS, ICT, tackles, CBI, recoveries, defensive
  contribution, xG/xA/xGI/xGC, price, ownership, form, set-piece order (`penalties_order`,
  `direct_freekicks_order`, `corners_and_indirect_freekicks_order`), photo code, squad number, status/news.
- `GET /api/fixtures/` — every fixture with kickoff, scores, started/finished, minutes, per-match stats by player.
- `GET /api/element-summary/{id}/` — per-gameweek history and past seasons for one player.

### ESPN public soccer API (`eng.1` = Premier League)
- `…/site/v2/sports/soccer/eng.1/scoreboard[?dates=YYYYMMDD]` — matches with live state/clock, scores, team
  form strings, venue, attendance, goal/card events. Date ranges return 400; fetch per day.
- `…/summary?event={id}` — box score (possession, shots, on target, fouls, corners, offsides, saves, pens),
  key events, line-ups with formations, officials, attendance, headline.
- `…/teams/{id}/roster` — squads; the source of shirt numbers (`getRosterNumbers`, joined into `getBootstrap`).

### Imagery (all verified 200 OK)
- Badges: `https://resources.premierleague.com/premierleague/badges/t{code}.svg` (+ `/50/t{code}.png`,
  `premierleague25/badges/{code}.svg`). `code` = FPL `teams[].code`.
- Player photos: `https://resources.premierleague.com/premierleague25/photos/players/{500x500|110x140|40x40}/{code}.png`
  (the 2025 library: this season's kits, no `p` prefix; other sizes return 403). `code` = FPL `elements[].code`.
  Coverage on 17 Nov 2026: 627 of 672 players, against 377 in the older
  `premierleague/photos/players/250x250/p{code}.png` library, which also shows many players at a former club.
  `PlayerPhoto` tries requested size, other new size, old library, then a silhouette (`playerPhotoChain`).
- Kits: `https://fantasy.premierleague.com/dist/img/shirts/standard/shirt_{teamcode}-220.webp` (`_1` for GK).
- Stadium photos: Wikimedia Commons URLs with licence/author stored in `data/stadiums.json`.
- Satellite tiles: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`.
- Optional, keyed: Google 3D Maps (Maps JavaScript API `maps3d` library) for the photorealistic fly-in. See §6.

### Deliberately not used
- `footballapi.pulselive.com` (premierleague.com internal API) requires spoofing an Origin header. Skipped.
- football-data.org / API-Football: optional keyed fallbacks, not wired.

### Caching (`next.config.ts` → `cacheLife` profiles)
| Profile | stale / revalidate / expire | Used for |
|---|---|---|
| `live` | 0 / 30 s / 120 s | fixtures while any match is in play, live scoreboard, in-progress summaries |
| `results` | 30 s / 2 min / 10 min | fixtures, standings, standings history, records, next fixture, scoreboard with upcoming matches |
| `stats` | 60 s / 5 min / 30 min | FPL bootstrap, player element summaries |
| `settled` | 5 min / 1 h / 1 day | finished scoreboards, finished match summaries, rosters |
| `reference` | 1 h / 7 d / 30 d | reserved for Wikimedia data |

Rule learned the hard way: inside a `"use cache"` function call `cacheLife()` exactly once per invocation.
Use `if/else` branches, never a default call followed by a conditional override.

Cache Components also forbids `new Date()` / `Date.now()` in the prerendered shell. Anything time-dependent
(countdown, "updated Ns ago", age) lives in a client component or inside a `"use cache"` function.

---

## 4. Project structure

```
app/
  layout.tsx            Providers (theme, react-query, tooltip) + sidebar + header shell
  page.tsx              Home: countdown banner, stat tiles, mini table, top scorers, records feed
  loading.tsx  error.tsx  not-found.tsx
  live/page.tsx         Live scores (client polling via /api/live) + current gameweek strip
  fixtures/page.tsx     Gameweek selector (?gw=N), grouped by date
  fixtures/[id]/page.tsx  Match page: hero, ESPN match sheet (stats bars, timeline, line-ups), FPL match facts
  table/page.tsx        Full table (overall/home/away) + Position Evolution bump + Points Evolution line
  clubs/page.tsx        Club cards ordered by position
  clubs/[slug]/page.tsx Stadium fly-in hero, tiles, form & streaks, home/away splits, fixtures, key players,
                        set-piece takers, stadium card, full squad by position
  players/page.tsx      Filterable grid (search, club ?club=slug, position, sort) with pagination
  players/[id]/page.tsx Hero, stat tiles, gameweek-by-gameweek bar chart + table, past seasons, next fixture
  stats/players/page.tsx  26 leaderboards grouped Attack/Defence/Discipline/FPL (?tab=key) + set-piece table
  stats/clubs/page.tsx  Six ranked bar charts, full club stats table, ESPN box-score averages + attendance
  head-to-head/page.tsx ?a=slug&b=slug picker, metric bars, radar, meetings, top scorers
  rivalries/page.tsx    11 derby cards sorted by heat with this-season record
  rivalries/[id]/page.tsx  Story, facts, this season's meetings and form, notable-match timeline
  stadiums/page.tsx     Satellite map of all 20 grounds + photo cards (?focus=id)
  form/page.tsx         Hottest/coldest tiles, results heatmap, momentum table
  changelog/page.tsx  legals/page.tsx
  api/live  api/standings  api/players  api/fixtures  api/match/[id]   JSON route handlers
  sitemap.ts  robots.ts  manifest.ts  icon.svg  apple-icon.tsx  opengraph-image.tsx   SEO and share card
  clubs/[slug]/opengraph-image.tsx  players/[id]/opengraph-image.tsx   per-entity share cards

components/
  app-sidebar.tsx  app-header.tsx  providers.tsx  theme-toggle.tsx
  section-card.tsx       Card with F1-style header (title, description, action, "View all" link)
  stat-tile.tsx          NumberFlow counter tile with delta pill, icon, glossary tooltip, media slot
  countdown-banner.tsx   Red gradient DD:HH:MM:SS banner (client)
  form-pills.tsx         W/D/L pills with opponent/score tooltips
  standings-table.tsx    Zones, rank movement, GD/points breakdown tooltips
  records-feed.tsx       Filterable "Stats & Records" cards
  gameweek-nav.tsx       Prev/next + select
  match-sheet.tsx  event-timeline.tsx  live-board.tsx
  club-hero.tsx          Fly-in hero overlay
  players-grid.tsx  player-history-chart.tsx  leaderboards.tsx  h2h-picker.tsx  stadiums-explorer.tsx  age.tsx
  cards/   club-card  player-card  match-card  rivalry-card
  charts/  theme.ts  chart-tooltip  position-bump  points-line  stat-bar  h2h-radar  form-grid
  tooltips/ stat-tooltip (StatTooltip + RichTooltip)  player-hover-card  club-hover-card
  media/   club-badge  kit  player-photo
  map/     map-style.ts (Esri style + WebGL check)  stadium-flyin  stadium-map  lazy.tsx (ssr:false wrappers)
           google-3d.ts (loader, typings, whenSteady)  stadium-flyin-3d  stadium-map-3d   (Google 3D, optional)
  reveal.tsx             Scroll-in entrance animation for card grids (motion)
  ui/      shadcn primitives (20 files)

lib/
  constants.ts (site, feedback and Google key env vars)  nav.ts  format.ts  utils.ts
  og.tsx                 Share-card renderer (entityCard, inlineImage)
  lite.ts                TeamLite / PlayerLite / StandingLite / FixtureLite serialisable shapes for client
                         components, plus zone helpers (top 5 UCL, 6 UEL, 7 UECL play-off, 18+ relegation)
  data/
    index.ts             Public cached getters (getBootstrap, getFixtures, getStandings, getStandingsHistory,
                         getRecords, getCurrentGameweek, getPlayerHistory, getScoreboardForDate,
                         getCurrentScoreboard, findEspnMatch, getMatchSummary, getSeasonMatches,
                         getSeasonMatchSummaries, getRoster)
    view.ts              Page-level helpers: getSeasonContext, getNextFixture, bump/line series, formRows,
                         seasonTotals
    types.ts  teams.ts (static JSON accessors)  images.ts (CDN URL builders)
    sources/ fpl.ts espn.ts     schemas/ fpl.ts espn.ts     normalize/ fpl.ts espn.ts
    derive/ standings.ts (table, history, form, streaks, points by GW)  leaders.ts (26 stat defs,
            leaderboards, set pieces, club aggregates)  records.ts  h2h.ts
            shirt-numbers.ts (FPL player to ESPN roster name matching)

data/
  team-meta.json   20 clubs: slug, fplId, code, espnId, names, abbr, nickname, founded, city, stadiumId, colours
  stadiums.json    20 grounds: coords, capacity, opened, Wikipedia, description, Commons image + licence
  rivalries.json   11 rivalries: heat, since, tagline, story, notableMatches, facts
  stat-glossary.json  44 definitions keyed by stat (feeds StatTooltip)

tests/fixtures/    recorded JSON from FPL + ESPN (bootstrap, fixtures, scoreboard, standings, teams, roster numbers)
feedback/          the owner's annotated screenshots for Phase 8 (file names say what each one is about)
.env.example       NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_FEEDBACK_URL, NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (all optional)
```

Design tokens live in `app/globals.css`: PL purple `#37003c`, pink `#e90052`, green `#00ff85`, cyan `#04f5ff`,
yellow `#ffd300`, plus `--win/--draw/--loss` and dark/light surfaces. Utilities: `.glass`, `.tabular`,
`.text-gradient-pl`, `.live-dot`, `.kenburns`, `.scrollbar-thin`.

---

## 5. Build phases and status

| Phase | Scope | Status |
|---|---|---|
| 0 | Scaffold, shadcn, theme tokens, sidebar/header shell, placeholder routes | Done (session 1) |
| 1 | Data layer: sources, schemas, normalisers, team mapping, derive functions, fixtures | Done (session 1); API route handlers done (session 2) |
| 2 | Core pages: Home, League Table + charts, Fixtures + match sheet, Live Scores | Done (session 2) |
| 3 | Clubs grid + detail with stadium fly-in, Players grid + detail, media components | Done (session 2) |
| 4 | Player Stats, Club Stats, Head-to-Head, Rivalries, Stadiums, Form heatmap | Done (session 2) |
| 5 | Verification and polish | Done (session 2): lint, typecheck, build and 22 tests green; every route walked in headless Chrome at 1440 px and 390 px |
| 6 | Backlog: shirt numbers, card entrance motion, SEO/metadata files, env config | Done (session 3), see §6 |
| 7 | Rivalry fact-check, per-club and per-player share cards, performance pass | Done (session 3), see §6 |
| 8 | Owner feedback round 1: stadium photo, stadium fly-in polish, player photos | In progress (session 3/4): photo fixes done; Google 3D fly-in and stadiums map working with a Demo Key |

Session 1 ended when the API connection dropped mid-scaffold and the usage limit was hit. Session 2 resumed
from the transcript, fixed the cache-profile type errors, wrote every component and page listed above, then
fixed everything the build and browser walkthrough surfaced (see §7).

---

## 6. Progress log, verification and next steps

Verified on 16 Nov 2026 against live data (Arsenal top on 27 pts after 10 games, Haaland 9 goals, Isak 7):

- `npm run lint`, `npm run typecheck`, `npm run test` (22 passing) and `npm run build` (56 pages) all green.
- Every sidebar route plus `/fixtures/[id]`, `/players/[id]`, `/rivalries/[id]`, `/head-to-head?a=&b=`,
  `/stats/players?tab=`, `/fixtures?gw=` and a 404 walked in headless Chrome at 1440 px and 390 px with zero console
  errors. Screenshots were reviewed for layout, imagery, charts, the stadium fly-in and the satellite map.
- Known cosmetic noise in `next dev` only: "URL data accessed outside Suspense" advisories when links prefetch; the
  production build treats those routes as static, so they were left alone.

Phase 6 (17 Nov 2026):

- Shirt numbers: `lib/data/derive/shirt-numbers.ts` matches FPL players to ESPN roster entries by name within a club
  (five passes, strictest first; an entry is only claimed when exactly one player fits). Against live data 555 of 672
  players matched, 453 of the 459 with minutes; all 62 non-exact matches were reviewed by hand and were correct. The
  rest are absent from ESPN's rosters and simply show no number. `getRosterNumbers` is cached on the `settled` profile
  and a failed roster fetch only drops that club's numbers.
- Motion: `Reveal` wraps cards on `/clubs`, `/players`, `/rivalries` and the club squad grid.
- SEO: `app/sitemap.ts` (504 URLs), `robots.ts`, `manifest.ts`, `opengraph-image.tsx`, `icon.svg`, `apple-icon.tsx`;
  `metadataBase` from `NEXT_PUBLIC_SITE_URL`. The default Next favicon was removed.
- Config: `.env.example`; the sidebar Feedback link reads `NEXT_PUBLIC_FEEDBACK_URL` and is hidden when unset.
- ESLint now ignores the vendored `public/maplibre-gl-worker.mjs` (it produced 1,098 warnings).
- Verified: lint (0 problems), typecheck, 26 tests, build (61 pages); `/`, `/clubs`, `/players`, `/rivalries`,
  `/clubs/arsenal`, `/players/411`, `/table` checked in headless Chrome at 1440 px and 390 px against `next start`:
  no console errors, no cards left hidden after scrolling, no horizontal overflow. The other routes were not
  re-walked this session.

Phase 7 (17 Nov 2026):

- Rivalries: every date, score and fact in `data/rivalries.json` was reviewed; ten corrections applied (Spurs never
  clinched a title at Arsenal's ground, Adebayor's move, the Liverpool/United trophy count, the dates of Sunderland's
  six-win run, an unverifiable Shearer stat, the Arsenal v Chelsea finals count, Wenger's "heaviest defeat" wording).
  The match dates and scores were all correct. Two claims were confirmed online (2025/26 champions, Shearer's last
  goal); the rest of the review is from general knowledge, not a source-by-source audit.
- Share cards: `lib/og.tsx` (`entityCard`, `inlineImage`) plus `opengraph-image.tsx` under `clubs/[slug]` and
  `players/[id]`. Remote art is fetched and inlined; if it or the live feed fails the card renders without it.
  Club, player and rivalry pages now have their own meta descriptions.
- Performance: player headshots go through the Next image optimiser via `getImageProps` in `PlayerPhoto` (the CDN
  only serves ~300 KB PNGs). `/players` dropped from about 7.3 MB to 0.3 MB transferred, `/` from 1.5 MB to under
  0.1 MB. The club page "leaders" photos now use `PlayerPhoto`, so missing ones fall back to a silhouette.
- Measured with Playwright against `next start` on localhost, unthrottled (median of 3): LCP 0.2-1.0 s, CLS 0.000-0.001
  on `/`, `/table`, `/clubs`, `/players`, `/stats/players`, `/clubs/arsenal` at desktop and mobile widths. Lighthouse
  itself was not run (installing it was blocked in the session), so there is no Lighthouse score.
- Verified: lint, typecheck, 26 tests, build (61 pages); 17 routes walked at 1440 px and 390 px, all 200 with no
  broken images. Remaining console noise is 403s for headshots the CDN does not have (they show the silhouette).

Phase 8, part 1: stadium maps (17 Nov 2026, from the owner's feedback in `feedback/`):

- The owner's reference frames are Google Earth photorealistic 3D imagery. Flat satellite tiles cannot reproduce
  that, so a Google 3D Maps path was added: `components/map/google-3d.ts` (loader, typings, `whenSteady`),
  `stadium-flyin-3d.tsx` (club hero: wide shot, 7 s sweep in, endless slow orbit) and `stadium-map-3d.tsx`
  (stadiums page). It switches on when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set.
- NOT YET SEEN WORKING: no key was available, so the 3D render, camera moves and pins are untested. Verified only:
  the library loads and exposes the API used; with an invalid key the page falls back to MapLibre after 10 s
  (Google fires no error event for a rejected key, hence the "steady frame within 10 s" check) and later maps on
  the same page fall back at once.
- Google requires its logo/attribution to stay visible; the hero overlay gets extra bottom padding in 3D mode.
  Check this once a key is in.
- Keyless MapLibre fly-in reworked: opens a few miles out instead of above the UK, waits for tiles before
  starting, eased 7 s move, pitch lowered from 58 to 46 to reduce smearing of the flat imagery.
- Stadiums page photo: the 18 s Ken Burns zoom (the "hovering" the owner reported) is replaced by a fixed frame
  with a 300 ms fade. Photos now load as 960 px / 500 px Commons thumbnails instead of 1920 px.

Phase 8, part 2: player photos (17 Nov 2026, `feedback/players cards outdated or missing.png`):

- Cause: the photo URLs pointed at the Premier League's older photo library, which has no picture for many
  players and still shows others in a previous club's kit (Rogers in a Villa shirt on the Chelsea page).
- Fix: `playerPhotoUrl` now targets the 2025 library, and `PlayerPhoto` walks `playerPhotoChain` (requested size,
  other new size, old library, silhouette). Share cards use the same chain.
- Result in the browser: Chelsea squad 39 of 40 real photos (1 silhouette, a youth player with no photo anywhere);
  Hull City 43 of 47; `/players` first page, `/stats/players` and `/` have no silhouettes. About 45 of 672 players
  have no photo in the new library; 9 of those are rescued by the old one.
- Verified: lint, typecheck, 26 tests, build (61 pages); `/clubs/chelsea`, `/clubs/hull-city`, `/players`,
  `/stats/players`, `/` checked in headless Chrome, no broken images.

Phase 8, part 3: Google 3D map rework (17 Nov 2026, owner chose Google Maps 3D over Cesium ion / keyless):

- Checked against Google's 3D Maps reference (updated 9 Nov 2026): every class, option and event used still exists.
- Google now offers a no-billing **Maps Demo Key** that covers 3D map rendering, so the 3D path can be tried
  without a billing account. Noted in `.env.example`.
- Club hero (`stadium-flyin-3d.tsx`): per-ground opening heading (`introHeading(id)`, stable hash), wider and
  more oblique opening shot (range 2600 m, tilt 72), close shot targeted relative to the ground (hillside grounds
  frame the same), and the club crest plus ground name floating 70 m above the stand once the camera arrives
  (`MarkerElement` with HTML content), as in the owner's Villa Park reference. Orbit repeats forever (`Infinity`).
- `/stadiums` (`stadium-map-3d.tsx`): crest pins (`MarkerInteractiveElement`, falls back to labelled 3D pins on
  older API versions) with a green ring on the selected one; `gestureHandling: COOPERATIVE` so the map no longer
  traps page scrolling (Google's default is GREEDY); Reset no longer lets a pending orbit restart.
- Key added (Maps Demo Key) to `.env.local` (git-ignored; `.env.example` keeps the variable blank, never put the
  key there, it is committed). SEEN WORKING in headless Chrome against `next start`: `/clubs/aston-villa`,
  `/clubs/chelsea` (wide shot, sweep, crest + name over the stand, orbit) and `/stadiums?focus=villa-park|anfield`
  (crest pins, fly-down, orbit), no fallback, no console errors.
- Follow-up fixes after seeing it: the hero gradient is masked off the bottom 24-44 px in 3D mode so Google's logo
  stays legible; `rounds` removed (Google now warns it is deprecated); `/stadiums` uses SATELLITE instead of HYBRID
  (hybrid scattered POI icons and road labels over the view); the `/stadiums` subtitle and `/legals` credit Google.
- Known: the hero shows an empty dark card until Google reports a steady first frame (~4 s in software-rendered
  headless Chrome; faster on a real GPU). A stadium photo could be shown underneath while it loads.
- Demo Key limits: daily cap, testing only per its terms. Before deploying, switch to a billed key restricted to
  the site's referrers.

Phase 8, part 4: owner feedback round 2 (17 Nov 2026, the 13:30+ screenshots in `feedback/`):

- Stadium photos made consistent (aerial, ground filling the frame, as Old Trafford / Emirates). Replaced in
  `data/stadiums.json`: Anfield, Elland Road, City Ground (Arne Müseler aerials, same series as Old Trafford),
  Craven Cottage (overhead, geograph), MKM (overhead bowl, CC0), Hill Dickinson (finished ground from the Liver
  Building roof). No open-licence aerials exist on Commons/Openverse for Coventry, Brentford or Bournemouth:
  Coventry and Brentford now use elevated full-pitch shots, Bournemouth is unchanged. Broken HTML in four credits fixed.
  Small sources (Craven Cottage 839 px, MKM 1068 px) are stored as 960px thumb URLs; upload.wikimedia.org
  originals were rate-limiting (429) during the session.
- `Stadium.aerialOutdated` (Hill Dickinson): Google's 3D tiles still show the building site, so the club hero shows
  the photo instead of the fly-in, and `/stadiums` adds a note under the description.
- Club hero: the club-colour wash over the map (the "weird hue") replaced by a neutral dark shade behind the text
  only, plus a 4px club-colour strip on the bottom edge.
- Club page: Form & momentum and Key players stack beside Fixtures (now 3 upcoming + 5 results) so the columns
  balance; Set-piece takers (3 columns) and Stadium (photo | details) are full-width rows. Stadium card uses a
  960px thumb instead of the 1920px image.
- Player page: the red-on-red news strip is now `NewsPill` (status dot + label: Doubtful/Injured/Suspended/
  Unavailable, readable text on dark glass).
- Verified: typecheck, lint, 26 tests, build; `/stadiums`, `/clubs/everton`, `/clubs/arsenal`, `/players/411`,
  `/players/32` screenshotted at 1440 px against `next start`. Mobile widths not re-walked.
- Note: the code base has no Prettier config; `app/clubs/[slug]/page.tsx` was formatted with `--print-width 200`.

Phase 8, part 5: owner-supplied stadium photos (19 Nov 2026):

- Four photos the owner downloaded were converted with `sharp` to JPEG at 500/960/1920 px and stored in
  `public/stadiums/{id}-{width}.jpg`: Craven Cottage, MKM, Hill Dickinson (finished ground, replaces the
  construction-era shot) and CBS Arena. `commonsThumb` handles both Commons and these local paths. A watermarked
  Getty Coventry shot was not used. The MKM source is only 900 px wide, so its 960/1920 files are 900 px.
- These are press-agency photos (IMAGO and unknown sources), credited "All rights reserved". Fine for local use;
  license them or swap back to Commons before deploying publicly. `/legals` says so.
- Verified: typecheck, lint, 26 tests, build; the four club pages and `/stadiums` return 200, Everton hero screenshotted.
- Same day: Vitality (Bournemouth, IMAGO aerial, 4000 px source) and Gtech (Brentford, unknown source) added the same way.
  Gtech was then replaced by a sharper overhead aerial (1000 px wide, unknown source).

Phase 8, part 6: owner feedback round 3 (19 Nov 2026):

- `/stadiums`: clicking a card below the map scrolls the window to the top (smooth unless reduced motion) and only
  then selects the ground, so the 3D fly-in plays in view (`pickFromList` in `stadiums-explorer.tsx`, waits for
  `scrollend` with a 1 s fallback). Map pins still select immediately.
- Sorting: `components/sort-toggle.tsx` (`SortToggle` arrow button, `nextSort`). Player leaderboards flip the
  shown top 25 (ranks stay true ranks; "lowest first" is the bottom of the top 25, not of all players). Club Stats is
  now client components in `components/club-stats-tables.tsx`: `ClubRankCard` (each chart flips highest/lowest 10),
  `ClubStatsTable` and `MatchStatsTable` (every column sortable, active column shaded).
- Verified in headless Chrome against `next start`: scroll from y=1818 to 0 then fly-in to Vitality; Goals board
  flips Haaland-first to bottom-of-25; club table sorts by GF both ways; match table sorts by fouls; no page errors.
- Gotcha: when the background server is reaped for low memory, the `next start` node process can survive and keep
  port 3000 (serving the old build). Check `Get-NetTCPConnection -LocalPort 3000` before restarting.

Phase 9, step 1: shot maps and xG on match pages (28 Nov 2026):

- Source: Understat was the plan, but it has shown a "We will come back soon" page since about 9 Nov 2026. ESPN's
  summary feed (already used) turned out to carry every attempt in `commentary` with Opta-style coordinates
  (`fieldPositionX/Y`, attacking towards x = 100; `goalPositionY`), outcome in the play type, and body part,
  situation and assist in the text. The owner chose ESPN shots plus our own xG model over waiting.
- `parseShots` (`lib/data/normalize/espn.ts`) -> `MatchSummary.shots` (shots, own goals, xG totals). Team by
  display name against the header; stoppage time read from the label (ESPN's numeric clock stops at 45:00/90:00).
  Commentary is parsed with `.catch`, so a malformed feed drops the shot map, not the match page.
- xG model: `lib/data/derive/xg.ts`, logistic regression on distance, goal-mouth angle, header, situation; penalties
  0.76. Fitted by `scripts/fit-xg.mjs` to 3,117 non-penalty shots (GW1-12): CV AUC 0.75, calibrated within 1-2 points
  per band; season total 303.5 xG v 305 non-own goals. Refit occasionally as the season grows.
- Validated on all 114 finished matches: shots + own goals reproduce every score; shot counts match the box score.
- UI on `/fixtures/[id]`: xG under the score (own Suspense), xG row in Team stats, Shot map card (hover/tap/focus
  tooltip, line to where the shot went, Both/home/away filter) and xG race card (step lines, goal dots, crosshair with
  score and totals). `matchColors` in `lib/colors.ts` swaps the away colour when the two clubs' colours clash.
  Glossary key `matchXg`; `/legals` credits ESPN and says the xG is our estimate.
- Verified: lint, typecheck, 35 tests (9 new in `tests/shots.test.ts`), build; `/fixtures/118` driven in Chrome
  over CDP at 1440 px and 390 px (hover tooltips, crosshair, no horizontal overflow, no console errors).
- Gotcha: `chrome --headless=new --window-size=390,...` lays out wider than 390 px and crops, so every page looks
  cut off. Use CDP `Emulation.setDeviceMetricsOverride` for real mobile checks.
- Superseded the same day by Phase 9 step 2 (below): the owner compared with ESPN's match page and our xG was off.

Phase 9, step 2: official xG and an ESPN-style match centre (28 Nov 2026, `feedback/xg and other stats comapred to espn/`):

- Cause of the xG gap: our location-only model cannot see defenders or the keeper. Forest 3-2 Chelsea: ours 1.50 v 0.80,
  ESPN 1.45 v 1.22; Emegha's 54' goal alone was 0.21 (ours) v 0.72 (Opta).
- ESPN's core API (`sports.core.api.espn.com`) has Opta xG + xGOT, distance, situation (`shotInfo`), body part
  (`contactType`), goal-mouth y/z (`goalPositionY/Z`; posts ~44.6/55.4, bar ~38) and athlete ids on every shot
  (`/events/{id}/competitions/{id}/plays`, paged, ~1,400 plays/match), and ~170 team stats per match
  (`/competitors/{teamId}/statistics`). Checked Aug-Nov: every shot has xG; shot counts match the box score.
- `getMatchSummary` now also fetches core plays + both teams' stats (`getCoreExtras`, each part fails on its own).
  `parseCoreShots` is primary; commentary + our model (`lib/data/derive/xg.ts`) is the fallback (`MatchShots.source`).
  Headline totals use ESPN's team `expectedGoals` (per-shot sums can differ by up to ~0.06). Own goals in the core
  feed are credited to the side that benefits (as in the site feed).
- Match page rebuilt as `components/match/match-centre.tsx`: ESPN-style Team stats (split bars, away hatched),
  Expected goals / Shots / Attack / Passes / Goalkeeping / Defence / Duels / Fouls tables (`stat-groups.ts` picks the
  ESPN stat keys), shot explorer (period / player / outcome filters, Size-by-xG, selected-shot card with mini goal
  frame, "n of N" stepping), goal-frame card, xG race. ESPN marker vocabulary: football = goal, ⊘ = save, ⊙ = block,
  ring = off target (woodwork dashed), on white discs. Pitch is ESPN green, deepened in dark mode.
- `lib/colors.ts` rewritten: OKLab ΔE ≥ 15, simulated protan/deutan/tritan ΔE ≥ 8, 3:1 contrast, per theme via
  CSS `light-dark()`. All 380 pairings pass the dataviz validator in both themes; `tests/colors.test.ts` guards it.
- Part 3: result cards show xG (`MatchCard xgFor`, `getFixtureXg` -> `getMatchXg`, 2 small requests per match);
  season shot maps on player pages and club pages (`lib/data/season-shots.ts`, `components/match/season-shot-map.tsx`).
  ESPN athlete ids join to FPL players via `matchRosterEntries` (the shirt-number matcher now returns the roster
  entry; `Player.espnId`). Club shot map renders per request (`connection()`) so builds don't fetch every match.
- New `archive` cacheLife profile (6 h revalidate, 30 day expiry) for matches finished over 30 h ago.
- Known: ESPN and FPL both credit Opta but per-match xG differs (Haaland GW1-11: ESPN 7.44 v FPL 8.09; up to 0.26 in
  one match). Leaderboards and stat tiles keep FPL's figure; shot maps say theirs comes from ESPN.
- Not built: ESPN's "last five meetings" (not in any feed we read) and ESPN's player-stats tab.
- Verified: lint, typecheck, 43 tests (`tests/shots.test.ts` checks Forest v Chelsea against ESPN's page: 1.45/1.22,
  open play 0.46/1.01, xGOT 2.79/1.75, Delap 0.06/0.15/22 yds), build; 10 sampled matches reproduce score and team
  xG; `/fixtures/119`, `/fixtures/118`, `/players/411`, `/clubs/arsenal`, `/fixtures` driven in Chrome at 1440/390 px.

Phase 10: FotMob-style match page, line-ups on a pitch, momentum, player fixtures (7 Dec 2026, `feedback/latest feedbacka nd fixes/`):

- Owner asked for: FotMob's match stats (All / 1st / 2nd, attacking zones), a momentum chart, line-ups on a pitch, more
  than one "Next up" fixture, the season shot map laid out pitch-left / tiles-right, and a fix for the serif font in
  the shot map's situation dropdown (a native `<select>`; Windows draws its list in the system font).
- Match page (`components/match/match-centre.tsx`) is now tabbed (`match-tabs.tsx`; tab kept in the URL hash
  `#stats` / `#lineups`): Overview (team stats, xG, momentum, shot map, goal frame, xG race, timeline), Stats
  (`match-stats-panel.tsx`), Line-ups (`lineup-pitch.tsx`). The old list `LineupsCard` is the fallback when ESPN has
  no starters.
- `lib/data/derive/match-analysis.ts` (`MatchSummary.analysis`) works from the core play-by-play (~1,470 Opta events;
  x/y from the acting side's view, y = 0 its right touchline):
  - Half splits: a stat is shown by half only if its full-match play count equals ESPN's official figure for both
    sides (`periodKeys`). Passes, tackles and duels never match, so they are whole-match only; yellows fail when a
    second yellow becomes a red. xG by half shares the official team xG in proportion to per-shot sums (per-shot
    2.91 v team 2.73 in Chelsea v Liverpool). Possession by half = share of on-ball actions (checked within 4 pts).
  - Attacking zones: on-ball actions in the opponent's half by width third; within ~4 pts of FotMob.
  - Momentum: our own estimate (opponent-half actions weighted by depth squared, shots by xG, Gaussian-smoothed per
    half, scaled to ±1). Glossary key `momentum` says so. ESPN's numeric clock stops at 45:00/90:00.
- New stat rows: Shots off target (ESPN counts blocked attempts in it), Blocks (`blocksMade` = opponent's blocked
  shots, added in `withDerivedStats`). FotMob's physical stats (distance, sprints) are in no feed we read; not built.
- Line-ups: roster schema now reads `formationPlace`, per-player `stats` and `plays` (goals, assists, cards, sub
  minute). `components/match/lineup-layout.ts` sorts starters deepest to most advanced and cuts them by the formation
  digits (LM/RM are the pivot in a 4-2-3-1 but wide men in a 4-4-2), then orders each row left to right. Horizontal
  pitch at md+, vertical on phones. Chips join FPL players on `espnId` (photo, web name, link) and switch between Match
  / Season G+A / FPL points / FPL price (FotMob's transfer values have no free source). ESPN has no coach data.
- Player page "Next up": next 8 fixtures with an FPL difficulty-coloured strip. Season shot map (player + club):
  pitch left (3fr), stat tiles 2 x 3 stretched to the pitch height (stacked on mobile); situation filter is the
  shadcn `Select`.
- Verified: typecheck, lint, 51 tests (8 new in `tests/match-analysis.test.ts` against Chelsea 3-0 Liverpool,
  fixture `tests/fixtures/espn-che-liv.json`), `next build`; `/fixtures/134` (all three tabs, 1st-half toggle via
  CDP clicks), `/players/430`, `/clubs/arsenal` (dropdown open) driven in Chrome at 1440 px and 390 px, no console
  errors.
- Gotcha: after editing a client component, `next dev` served stale server HTML for it (hydration mismatch showing the
  old markup) until the dev server was restarted.

- Follow-up the same evening (owner screenshots loose in `feedback/`, FotMob references): larger type across stat
  tables (15 px rows), Stats tab as balanced CSS columns (`lg:columns-2`, no tall gap), Match facts hides empty
  categories. Attacking zones redrawn FotMob-style: dark pitch, tag-shaped arrows with a gradient fading towards
  halfway, team-colour pills with contrast-picked text. Line-ups on a dark pitch (CSS-border markings so the centre
  circle stays round), height capped at clamp(500px, 44vw, 660px), FotMob-sized photos (56 px at lg) and 15 px names;
  compact chips on phones. `PlayerPhoto` pins width/height inline, so pass `style={{ width: undefined, height:
  undefined }}` when sizing it with classes.

- Second follow-up: the Stats tab still showed a ~180 px gap (CSS columns can only break between whole cards). Now
  `components/match/balanced-columns.tsx` measures each card (ResizeObserver), brute-forces the order-preserving
  two-column split with the smallest height difference (first card pinned top-left), and puts Attacking zones last in
  the shorter column, stretched to fill (its natural height is read with the stretch briefly off, to avoid a resize
  loop). One column below lg. Line-up view switch (Season G+A / FPL points / FPL price) now also tags every substitute.

### Next steps (in priority order)

1. **Owner review of Phase 8** at `npm run build && npm run start`: `/stadiums` (photo no longer drifts),
   `/clubs/chelsea` (photos, keyless fly-in). More feedback items may follow; the owner said there were "a few".
2. **Google 3D (working 17 Nov 2026 with a Demo Key).** Remaining: owner review on a real GPU, and a billed key
   before deploying. The original checklist, now done except billing: rebuild, then check and tune, none of which has been seen
   working: the 3D render itself, the wide-shot and close-up camera values in `stadium-flyin-3d.tsx`, the orbit,
   the pins on `/stadiums` (`stadium-map-3d.tsx`), that Google's logo and attribution stay visible under the hero
   overlay, and what a 3D map load is billed as. Getting the key: Cloud console project with billing, enable
   "Maps JavaScript API" and "Map Tiles API", create a key restricted to the site's addresses.
3. **Weak stadium photos:** Hill Dickinson is a construction-era picture and the Anfield card mostly shows
   Stanley Park. Swap both in `data/stadiums.json` for better Commons photos (not yet asked for; offered).
4. **Commit the work.** Everything since the Create Next App commit is uncommitted on `master`. Do not commit
   `.env.local`; decide whether `feedback/` belongs in the repo.
5. **Before deploying:** set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_FEEDBACK_URL`; run Lighthouse
   (`npx lighthouse <url> --preset=desktop`) for a real score (`/table` has the most main-thread work; lazy-mount
   its two charts if the score is low); note that on Vercel each distinct headshot and width counts against the
   image optimisation quota.
6. **Known limits, no fix available:** about 36 players have no photo in either library and show a silhouette;
   the 2D satellite fly-in cannot look like the 3D reference.

## 7. Gotchas and decisions

- Lint runs the React Compiler rules: no `setState` inside `useEffect`, no components defined inside render, no
  `Date.now()` during render. Use `hooks/use-mounted.ts`, `hooks/use-now.ts` and `useSyncExternalStore` patterns.
- Server pages must pass icons to client components as elements (`icon={<Trophy />}`), never as component references.
- `usePathname()` in the sidebar/header is wrapped in `Suspense` so the static shell can prerender.
- FPL sends `known_name: ""` (not null) for most players; the normaliser coerces it to `null`.
- The Turbopack CSS resolver cannot follow `shadcn`'s package export, so `app/shadcn.css` is a vendored copy of
  `node_modules/shadcn/dist/tailwind.css`. MapLibre's worker is likewise vendored to `public/maplibre-gl-worker.mjs`
  and registered with `setWorkerUrl` in `components/map/map-style.ts`. Re-copy both after upgrading those packages.
- Base UI `Select.Value` renders the raw value unless given a function child; every select maps values to labels.
- Base UI `Button` needs `nativeButton={false}` when `render` is a `Link`.
- Headless browser walkthrough script: scratchpad `pw/walk.mjs` (Playwright against system Chrome, `channel: "chrome"`;
  set `MSYS_NO_PATHCONV=1` in Git Bash so routes keep their leading slash).
- shadcn base-nova: use `render={<Link href=… />}` on `Button`, `SidebarMenuButton`, `TooltipTrigger`,
  `HoverCardTrigger`. `Select.onValueChange` can receive `null`; guard with `v && …`. `ToggleGroup` value is
  an array.
- The `next/image` component is not used; badges and kits are plain `<img>` with explicit width/height (player
  headshots are the exception: `PlayerPhoto` builds an optimised `src`/`srcSet` with `getImageProps`), and the
  `@next/next/no-img-element` lint rule is disabled in `eslint.config.mjs`.
- ESPN team ids are mapped to FPL ids through `data/team-meta.json` (`fplIdFromEspn`). If a club is missing
  from that file, its ESPN events will have `teamId: null`.
- Standings are computed from FPL fixtures, not fetched from ESPN, so they update the moment a fixture is
  marked finished. `rankChange` compares against the table after the previous gameweek.
- `getSeasonMatchSummaries` fans out to one ESPN request per finished match (100+ after GW10) in batches of 8.
  It is cached for an hour and only used by the Club Stats box-score section, which is wrapped in Suspense.
- Set-piece takers come from FPL's `*_order` fields; a club with none listed shows "Not listed".
- Zone colours assume five Champions League places for 2026/27; adjust `zoneFor` in `lib/lite.ts` if the
  allocation changes.
- Reference screenshots of the F1 dashboard are in
  `C:\Users\athpa\AppData\Local\Temp\claude\882dd7e88964bb15\03572445-6084-4ba3-b18b-51359b4777b5\images\`
  (temp folder; copy them into `references/` in the repo if they are still needed).
- 16 Nov 2026: vendored MapLibre worker to public/maplibre-gl-worker.mjs and shadcn tailwind.css to app/shadcn.css (Turbopack resolver limits).

- **FPL `finished` lags full time (fixed 28 Nov 2026).** FPL sets `finished` only after bonus points are confirmed,
  often a day or more after the whistle; `finished_provisional` flips at full time. `normalizeFixture` now sets
  `Fixture.finished = finished || finished_provisional`, so results, the table, form and H2H update as soon as a
  match ends. Before this, a whole gameweek's results could be missing (GW12 on 28 Nov showed GW11 as latest).
