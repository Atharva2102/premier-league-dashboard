import {
  Activity,
  BarChart3,
  CalendarDays,
  Flame,
  Home,
  Landmark,
  ListOrdered,
  Radio,
  Shield,
  Swords,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  description?: string;
};

export const NAV_ITEMS: NavItem[] = [
  { title: "Home", href: "/", icon: Home, description: "Season overview" },
  { title: "Live Scores", href: "/live", icon: Radio, description: "Matchday as it happens" },
  { title: "Fixtures & Results", href: "/fixtures", icon: CalendarDays, description: "Every gameweek" },
  { title: "League Table", href: "/table", icon: ListOrdered, description: "Standings and position race" },
  { title: "Clubs", href: "/clubs", icon: Shield, description: "All 20 clubs" },
  { title: "Players", href: "/players", icon: Users, description: "Every registered player" },
  { title: "Player Stats", href: "/stats/players", icon: BarChart3, description: "Leaderboards" },
  { title: "Club Stats", href: "/stats/clubs", icon: Activity, description: "Attack, defence, discipline" },
  { title: "Head to Head", href: "/head-to-head", icon: Swords, description: "Compare any two clubs" },
  { title: "Rivalries & Derbies", href: "/rivalries", icon: Flame, description: "The fixtures that matter most" },
  { title: "Stadiums", href: "/stadiums", icon: Landmark, description: "Aerial tour of every ground" },
  { title: "Form & Momentum", href: "/form", icon: TrendingUp, description: "Who is hot, who is not" },
];

export function pageTitleFor(pathname: string): string {
  if (pathname === "/") return "Home";
  if (pathname === "/changelog") return "Changelog";
  if (pathname === "/legals") return "Legals";
  const exact = NAV_ITEMS.find((n) => n.href === pathname);
  if (exact) return exact.title;
  const prefix = NAV_ITEMS.filter((n) => n.href !== "/" && pathname.startsWith(n.href)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
  return prefix?.title ?? "Premier League";
}
