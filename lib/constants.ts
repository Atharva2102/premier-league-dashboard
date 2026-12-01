export const SEASON_LABEL = "2026/27";
export const SEASON_YEAR = 2026;
export const SITE_NAME = "Premier League Dashboard";
export const SITE_DESCRIPTION =
  "An unofficial Premier League analytics dashboard: live scores, league table, player and club stats, rivalries, stadiums and more.";

/** Public origin of the deployment; used for canonical URLs, the sitemap and social cards. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
/** Where the sidebar "Feedback" link points (an issues page, a form, a mailto:). The link is hidden when unset. */
export const FEEDBACK_URL = process.env.NEXT_PUBLIC_FEEDBACK_URL || "";

/**
 * Google Maps Platform key. When set, the stadium fly-in and the stadiums map use Google's photorealistic 3D
 * imagery; when empty (or if Google fails to start) they use the keyless Esri satellite map.
 */
export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

export const FPL_BASE = "https://fantasy.premierleague.com/api";
export const ESPN_SITE_BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1";
export const ESPN_V2_BASE = "https://site.api.espn.com/apis/v2/sports/soccer/eng.1";
export const ESPN_CORE_BASE = "https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1";
export const PL_RESOURCES = "https://resources.premierleague.com";
export const FPL_SHIRTS = "https://fantasy.premierleague.com/dist/img/shirts/standard";

export const USER_AGENT = "PremierLeagueDashboard/0.1 (+unofficial fan project)";
