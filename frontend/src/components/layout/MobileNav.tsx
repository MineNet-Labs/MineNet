"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IconHeadphones, IconMenu2, IconSettings, IconX } from "@tabler/icons-react";
import { PORTALS, navFor, useNewBadges, type NavItem } from "./Sidebar";
import { useMe } from "@/lib/store";

/** Hamburger + slide-in menu for screens narrower than the sidebar layout. */
export function MobileNav({ items, home = "/miner" }: { items?: NavItem[]; home?: string } = {}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const me = useMe();
  const nav = items ?? navFor(me.role);
  const fresh = useNewBadges(nav, home, pathname);
  const links = [...nav.map((n) => ({ ...n, badge: fresh(n) })), { label: "Settings", href: `${home}/settings`, icon: IconSettings }, { label: "Support", href: `${home}/support`, icon: IconHeadphones }];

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
            {links.map(({ label, href, icon: Icon, ...rest }) => {
              const badge = "badge" in rest ? rest.badge : undefined;
              const active = href === home ? pathname === href : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] ${active ? "bg-primary-soft font-semibold text-[#1F5B3A]" : "text-ink/70 hover:bg-[#f4f7f5]"}`}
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
