"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrowBackUp, IconBell, IconChevronDown, IconLogout, IconRefresh, IconSearch, IconUmbrella } from "@tabler/icons-react";
import { useSignOut } from "@/components/wallet/useSignOut";
import { MenuItem, Popover, toast } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import type { NavItem } from "@/components/layout/Sidebar";
import { TopbarCrumb, iconBtnClass, searchClass, topbarClass } from "@/components/layout/TopbarCrumb";
import { noticeIcon } from "@/components/noticeIcon";
import { resetData, update, useStore } from "@/lib/store";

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
}: {
  nav: NavItem[];
  home: string;
  name: string;
  role: string;
  audience: string;
  searchHint?: string;
  onSearch: (q: string) => string;
  /** Extra account-menu entries for this portal (e.g. a workspace switch). */
  menu?: (close: () => void) => React.ReactNode;
}) {
  const router = useRouter();
  const signOut = useSignOut();
  const [q, setQ] = useState("");
  const all = useStore((s) => s.notices);
  const notices = all.filter((n) => n.audience === audience);
  const unread = notices.filter((n) => !n.read).length;
  const markRead = (id: string) => update((s) => ({ notices: s.notices.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");

  return (
    <header className={topbarClass}>
      <TopbarCrumb nav={nav} home={home} />
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 lg:gap-3">
      <form
        className={`${searchClass} hidden max-w-[340px] md:flex`}
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) router.push(onSearch(q.trim()));
        }}
      >
        <IconSearch className="size-4 shrink-0 text-ink/45" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchHint} aria-label="Search" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink/40" />
      </form>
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
              {unread > 0 && <button onClick={() => (update((s) => ({ notices: s.notices.map((n) => (n.audience === audience ? { ...n, read: true } : n)) })), close())} className="mt-1 block w-full border-t border-gray-100 px-3 pt-2.5 pb-1.5 text-center text-sm font-medium text-accent hover:underline">Mark all as read</button>}
            </>
          )}
        </Popover>
        <Popover
          align="right"
          panelClass="w-72"
          trigger={(_, toggle) => (
            <button onClick={toggle} aria-label="Account menu" className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white py-1 pr-2.5 pl-1">
              <span className="grid size-8 place-items-center rounded-full bg-[#1F5B3A] text-xs font-semibold text-white">{initials}</span>
              <IconChevronDown className="size-4 text-ink/60" />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="px-2 pt-2 pb-2">
                <p className="font-medium">{name}</p>
                <p className="text-xs text-ink/60">{role}</p>
              </div>
              {menu && <div className="border-t border-gray-100 py-1">{menu(close)}</div>}
              <div className="border-t border-gray-100 pt-1">
                <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: other portals</p>
                <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/miner"))}>Miner portal</MenuItem>
                <MenuItem icon={IconUmbrella} onClick={() => (close(), router.push("/insurer"))}>Insurer portal</MenuItem>
                {home !== "/supply" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/supply"))}>Supply chain portal</MenuItem>}
                {home !== "/compliance" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/compliance"))}>Compliance portal</MenuItem>}
                {home !== "/customs" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/customs"))}>RRA customs portal</MenuItem>}
                {home !== "/regulator" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/regulator"))}>RMB regulator portal</MenuItem>}
                {home !== "/inspector" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/inspector"))}>Site inspector portal</MenuItem>}
                {home !== "/transporter" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/transporter"))}>Transporter portal</MenuItem>}
                {home !== "/trade" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/trade"))}>Trade & Commerce portal</MenuItem>}
                {home !== "/warehouse" && <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/warehouse"))}>Warehouse portal</MenuItem>}
                <MenuItem
                  icon={IconRefresh}
                  onClick={async () => {
                    close();
                    if (await confirmAction({ title: "Reset demo data?", message: "All changes are replaced by the original sample data.", confirmLabel: "Reset", tone: "danger" })) {
                      resetData();
                      toast("Demo data reset", "info");
                    }
                  }}
                >
                  Reset demo data
                </MenuItem>
              </div>
              <div className="border-t border-gray-100 pt-1">
                <MenuItem icon={IconLogout} danger onClick={() => (close(), signOut())}>Sign out</MenuItem>
              </div>
            </>
          )}
        </Popover>
      </div>
      </div>
    </header>
  );
}
