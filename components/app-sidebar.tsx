"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, MessageSquare, ScrollText, Scale } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NAV_ITEMS } from "@/lib/nav";
import { FEEDBACK_URL, SEASON_LABEL } from "@/lib/constants";

function Logo() {
  return (
    <div className="flex items-center gap-2.5 px-1 py-1">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-pl-purple ring-1 ring-white/10">
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <path d="M12 3c-1.6 1.9-3.8 3-6.5 3v5.2c0 4.5 2.8 7.8 6.5 9.8 3.7-2 6.5-5.3 6.5-9.8V6c-2.7 0-4.9-1.1-6.5-3Z" fill="#fff" />
          <path d="M12 7.2 13.2 10h3l-2.4 1.8.9 2.9L12 13l-2.7 1.7.9-2.9L7.8 10h3L12 7.2Z" fill="#37003C" />
        </svg>
      </div>
      <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
        <div className="truncate text-sm font-bold">Premier League Dashboard</div>
        <div className="truncate text-[11px] text-muted-foreground">Unofficial · {SEASON_LABEL}</div>
      </div>
    </div>
  );
}

/** Menu rendered with a known pathname (null in the static shell, where nothing is highlighted). */
function NavMenu({ pathname }: { pathname: string | null }) {
  const isActive = (href: string) => (pathname === null ? false : href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <>
      <SidebarContent className="scrollbar-thin">
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton isActive={isActive(item.href)} tooltip={item.title} render={<Link href={item.href} />}>
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {FEEDBACK_URL ? (
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Feedback" render={<a href={FEEDBACK_URL} target="_blank" rel="noreferrer" />}>
                <MessageSquare />
                <span>Feedback</span>
                <ExternalLink className="ml-auto size-3.5 opacity-60" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          ) : null}
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Changelog" isActive={pathname === "/changelog"} render={<Link href="/changelog" />}>
              <ScrollText />
              <span>Changelog</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Legals" isActive={pathname === "/legals"} render={<Link href="/legals" />}>
              <Scale />
              <span>Legals</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}

function NavMenuLive() {
  const pathname = usePathname();
  return <NavMenu pathname={pathname} />;
}

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link href="/" aria-label="Home">
          <Logo />
        </Link>
      </SidebarHeader>
      <React.Suspense fallback={<NavMenu pathname={null} />}>
        <NavMenuLive />
      </React.Suspense>
      <SidebarRail />
    </Sidebar>
  );
}
