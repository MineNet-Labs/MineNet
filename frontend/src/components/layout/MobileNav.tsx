"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { hitsFor, usePortalSearch } from "./portalSearch";
import { useEffect, useState } from "react";
import { IconHeadphones, IconMenu2, IconSearch, IconSettings, IconX } from "@tabler/icons-react";
import { PORTALS, flatNav, navFor, useNewBadges, type NavItem } from "./Sidebar";
import { useMe } from "@/lib/store";

/** Hamburger + slide-in menu for screens narrower than the sidebar layout. */
export function MobileNav({ items, home = "/miner" }: { items?: NavItem[]; home?: string } = {}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const search = usePortalSearch(home);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const me = useMe();
  const nav = items ?? navFor(me.role);
  const fresh = useNewBadges(nav, home, pathname);
  const subs = new Set(nav.flatMap((n) => (n.children ?? []).map((c) => c.href)));
  const groups = new Set(nav.filter((n) => n.children?.length).map((n) => n.href));
  const allLinks = [...flatNav(nav).map((n) => ({ ...n, badge: fresh(n), sub: subs.has(n.href), group: groups.has(n.href) })), { label: "Settings", href: `${home}/settings`, icon: IconSettings }, { label: "Support", href: `${home}/support`, icon: IconHeadphones }];
  // The same single search as the sidebar: filters the menu and finds records.
  const t = q.trim().toLowerCase();
  const links = t ? allLinks.filter((l) => !("group" in l && l.group) && l.label.toLowerCase().includes(t)) : allLinks;
  const hits = hitsFor(search, q);
  const go = (href: string) => (setOpen(false), setQ(""), router.push(href));

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-10 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white lg:hidden">
        <IconMenu2 className="size-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-ink/20 lg:hidden" onClick={() => setOpen(false)} role="presentation">
          <nav
            aria-label="Main menu"
            onClick={(e) => e.stopPropagation()}
            className="flex min-h-full w-[280px] max-w-[85vw] flex-col bg-white px-3 py-5 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between pl-3">
              <span className="flex items-center gap-2.5">
                <BrandLogo variant="mark" height={30} />
                <span className="leading-tight">
                  <span className="block text-[15px] font-bold">MineNet</span>
                  <span className="block text-xs text-ink/50">{PORTALS[home]?.workspace ?? "Workspace"}</span>
                </span>
              </span>
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-10 place-items-center rounded-full bg-page">
                <IconX className="size-5" />
              </button>
            </div>
            <label className="mb-3 flex h-11 items-center gap-2 rounded-xl bg-page px-3 text-sm">
              <IconSearch className="size-4 shrink-0 text-ink/45" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  const firstPage = links.find((l) => !("group" in l && l.group));
                  if (e.key === "Enter" && (hits[0] || firstPage)) go((hits[0] ?? firstPage)!.href);
                }}
                placeholder={search?.hint ?? "Search here…"}
                aria-label="Search"
                className="w-full min-w-0 bg-transparent outline-none placeholder:text-ink/40"
              />
            </label>
            {hits.length > 0 && (
              <div className="mb-2 border-b border-gray-100 pb-2">
                <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-ink/45 uppercase">Records</p>
                {hits.map((h) => {
                  const HIcon = h.icon ?? IconSearch;
                  return (
                    <button key={h.href + h.label} onClick={() => go(h.href)} className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-[#f4f7f5]">
                      <HIcon className="mt-0.5 size-4 shrink-0 text-[#1F5B3A]" />
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{h.label}</span>{h.sub && <span className="block truncate text-xs text-ink/50">{h.sub}</span>}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {links.map(({ label, href, icon: Icon, ...rest }) => {
              // A group has no page: show its name as a heading over its pages.
              if ("group" in rest && rest.group)
                return (
                  <p key={href} className="flex items-center gap-3 px-3 pt-3 pb-1 text-[15px] font-medium text-ink/80">
                    <Icon className="size-5" stroke={1.8} /> {label}
                  </p>
                );
              const badge = "badge" in rest ? rest.badge : undefined;
              const active = href === home ? pathname === href : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 ${"sub" in rest && rest.sub ? "ml-6 border-l border-gray-200 py-2 text-sm" : "py-3 text-[15px]"} ${active ? "bg-primary-soft font-semibold text-[#1F5B3A]" : "text-ink/70 hover:bg-[#f4f7f5]"}`}
                >
                  <Icon className="size-5" stroke={1.8} /> <span className="flex-1">{label}</span>
                  {!!badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#1F5B3A] px-1.5 text-[11px] font-semibold text-white">{badge}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
}
