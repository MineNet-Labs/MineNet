"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { IconBell } from "@tabler/icons-react";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { Popover } from "@/components/ui";
import type { NavItem } from "@/components/layout/Sidebar";
import { TopbarCrumb, iconBtnClass, topbarClass } from "@/components/layout/TopbarCrumb";
import { registerSearch } from "@/components/layout/portalSearch";
import { noticeIcon } from "@/components/noticeIcon";
import { update, useStore } from "@/lib/store";

const noopSubscribe = () => () => {};

/**
 * Top bar for the partner portals (supply chain, and later the other roles):
 * search, notifications for that portal's audience, and the account menu.
 */
export function PortalTopbar({
  nav,
  home,
  name,
  role,
  audience,
  searchHint = "Search (e.g. Lot ID, Site…)",
  onSearch,
  menu,
  noticeStore = "notices",
}: {
  nav: NavItem[];
  home: string;
  name: string;
  role: string;
  audience: string;
  searchHint?: string;
  onSearch: (q: string) => string;
  /** Extra account-menu entries for this portal (e.g. the trade workspace switch). */
  menu?: (close: () => void) => React.ReactNode;
  /** Where this portal's notifications live (the admin keeps its own list). */
  noticeStore?: "notices" | "adminNotices";
}) {
  // The sidebar's search box is the portal's only search: hand it this portal's search.
  // Portals pass `onSearch` inline; keep the latest without re-registering on every render.
  const finder = useRef(onSearch);
  useEffect(() => {
    finder.current = onSearch;
  });
  useEffect(() => registerSearch(home, { hint: searchHint, find: (q) => finder.current(q) }), [home, searchHint]);
  const all = useStore((s) => s[noticeStore]);
  const notices = all.filter((n) => n.audience === audience);
  // Saved notices live in the browser: count them only after mount so the server HTML matches.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const unread = mounted ? notices.filter((n) => !n.read).length : 0;
  const markRead = (id: string) => update((s) => ({ [noticeStore]: s[noticeStore].map((n) => (n.id === id ? { ...n, read: true } : n)) }));

  return (
    <header className={topbarClass}>
      <TopbarCrumb nav={nav} home={home} />
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 lg:gap-3">
      <div className="flex shrink-0 items-center gap-2 lg:gap-3">
        <Popover
          align="right"
          panelClass="w-80"
          trigger={(_, toggle) => (
            <button onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className={iconBtnClass}>
              <IconBell className="size-[18px]" stroke={1.9} />
              {unread > 0 && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-semibold text-white">{unread}</span>}
            </button>
          )}
        >
          {(close) => (
            <>
              <p className="px-3 pt-2 pb-1 text-sm font-semibold">Notifications</p>
              {notices.slice(0, 5).map((n) => {
                const Icon = noticeIcon[n.kind];
                return (
                  <Link key={n.id} href={n.href} onClick={() => (markRead(n.id), close())} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-page">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft"><Icon className="size-4 text-accent" /></span>
                    <span className="flex-1"><span className={`block text-sm ${n.read ? "text-ink/70" : "font-medium"}`}>{n.text}</span><span className="block text-xs text-ink/50">{n.date}</span></span>
                  </Link>
                );
              })}
              {notices.length === 0 && <p className="px-3 py-3 text-sm text-ink/60">No notifications.</p>}
              {unread > 0 && <button onClick={() => (update((s) => ({ [noticeStore]: s[noticeStore].map((n) => (n.audience === audience ? { ...n, read: true } : n)) })), close())} className="mt-1 block w-full border-t border-gray-100 px-3 pt-2.5 pb-1.5 text-center text-sm font-medium text-accent hover:underline">Mark all as read</button>}
            </>
          )}
        </Popover>
        <AccountMenu name={name} subtitle={role} home={home} extra={menu} />
      </div>
      </div>
    </header>
  );
}
