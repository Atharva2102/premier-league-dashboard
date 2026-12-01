import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Live scoreboard while matches are in play
    live: { stale: 0, revalidate: 30, expire: 120 },
    // Fixtures/results/standings: refresh every 2 minutes
    results: { stale: 30, revalidate: 120, expire: 600 },
    // Player/team season stats from FPL bootstrap
    stats: { stale: 60, revalidate: 300, expire: 1800 },
    // Match sheets after full time, rosters, squad info
    settled: { stale: 300, revalidate: 3600, expire: 86400 },
    // Matches finished more than a day ago: Opta's post-match corrections are done, so keep them for a month
    // (season shot maps on player and club pages read every past match).
    archive: { stale: 3600, revalidate: 21600, expire: 86400 * 30 },
    // Wikimedia / reference data
    reference: { stale: 3600, revalidate: 86400 * 7, expire: 86400 * 30 },
  },
  images: {
    // Player headshots are the only optimised images; they change at most once a season.
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: "https", hostname: "resources.premierleague.com" },
      { protocol: "https", hostname: "fantasy.premierleague.com" },
      { protocol: "https", hostname: "a.espncdn.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
      { protocol: "https", hostname: "commons.wikimedia.org" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
