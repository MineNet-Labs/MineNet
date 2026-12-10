"use client";

import { IconSignature as IconActions } from "@tabler/icons-react";

import { IconLink as IconOnchain, IconReceipt } from "@tabler/icons-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { hitsFor, usePortalSearch } from "./portalSearch";
import { useEffect, useState } from "react";
import {
  IconChartBar,
  IconChecklist,
  IconBox,
  IconBeach,
  IconCalendarCheck,
  IconCash,
  IconFirstAidKit,
  IconNotes,
  IconBuildingBank,
  IconCertificate,
  IconUmbrella,
  IconBuildingStore,
  IconChevronDown,
  IconClipboardList,
  IconFileCertificate,
  IconFileText,
  IconHeadphones,
  IconHome,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconMapPin,
  IconPick,
  IconSearch,
  IconSettings,
  IconSpeakerphone,
  IconShieldCheck,
  IconUsers,
  IconUsersGroup,
  IconWallet,
  type Icon as TablerIcon,
} from "@tabler/icons-react";

/** `badge` shows a live count next to the label (e.g. items waiting in a queue). */
/**
 * `children` turns an entry into a collapsible group (e.g. Participants → Miners, Transporters…).
 * A group has no page of its own: its row opens and closes the list, and `href` only marks the
 * group's URL prefix.
 */
export type NavItem = { label: string; href: string; icon: TablerIcon; badge?: number; children?: NavItem[] };

/** Every entry, groups opened up: for breadcrumbs and the mobile menu. */
export const flatNav = (nav: NavItem[]): NavItem[] => nav.flatMap((n) => [n, ...(n.children ?? [])]);

/**
 * The HQ (owner) sidebar: 12 areas in the order HQ works. Mine shafts, site
 * workers and the site salary budget live as tabs inside each mining site.
 */
export const ownerNav: NavItem[] = [
  { label: "Overview", href: "/miner", icon: IconHome },
  { label: "Approvals & Requests", href: "/miner/approvals", icon: IconChecklist },
  { label: "Mining Sites", href: "/miner/mining-sites", icon: IconMapPin },
  { label: "Extraction Records", href: "/miner/extraction-records", icon: IconClipboardList },
  { label: "Mineral Lots", href: "/miner/mineral-lots", icon: IconBox },
  { label: "Marketplace", href: "/miner/marketplace", icon: IconBuildingStore },
  { label: "Orders & Escrow", href: "/miner/orders", icon: IconReceipt },
  { label: "Contracts & Buyers", href: "/miner/contracts", icon: IconFileCertificate },
  { label: "Workers & Roles", href: "/miner/workers", icon: IconUsers },
  { label: "Inspections & Audits", href: "/miner/inspections", icon: IconShieldCheck },
  { label: "Documents & Licences", href: "/miner/documents", icon: IconFileText },
  { label: "Payments & Finance", href: "/miner/payments", icon: IconWallet },
  { label: "Reports", href: "/miner/reports", icon: IconChartBar },
  { label: "On-chain", href: "/miner/onchain", icon: IconOnchain },
  { label: "On-chain actions", href: "/miner/actions", icon: IconActions },
];

/** Every miner route; site managers and HR get the subset their role can open. */
export const minerNav: NavItem[] = [
  { label: "Overview", href: "/miner", icon: IconHome },
  { label: "My Requests", href: "/miner/approvals", icon: IconChecklist },
  { label: "Mining Sites", href: "/miner/mining-sites", icon: IconMapPin },
  { label: "Mine Shafts", href: "/miner/mine-shafts", icon: IconPick },
  { label: "Extraction Records", href: "/miner/extraction-records", icon: IconClipboardList },
  { label: "Mineral Lots", href: "/miner/mineral-lots", icon: IconBox },
  { label: "Marketplace", href: "/miner/marketplace", icon: IconBuildingStore },
  { label: "Orders & Escrow", href: "/miner/orders", icon: IconReceipt },
  { label: "Inspections", href: "/miner/inspections", icon: IconShieldCheck },
  { label: "Workers", href: "/miner/workers", icon: IconUsers },
  { label: "Job Adverts", href: "/miner/jobs", icon: IconSpeakerphone },
  { label: "Licence & Validation", href: "/miner/licence", icon: IconCertificate },
  { label: "Documents", href: "/miner/documents", icon: IconFileText },
  { label: "Payments & Escrow", href: "/miner/payments", icon: IconWallet },
  { label: "Financing", href: "/miner/financing", icon: IconBuildingBank },
  { label: "Insurance", href: "/miner/insurance", icon: IconUmbrella },
  { label: "Reports", href: "/miner/reports", icon: IconChartBar },
  { label: "Attendance", href: "/miner/attendance", icon: IconCalendarCheck },
  { label: "Payroll", href: "/miner/payroll", icon: IconCash },
  { label: "Leave", href: "/miner/leave", icon: IconBeach },
  { label: "Safety Incidents", href: "/miner/incidents", icon: IconFirstAidKit },
  { label: "Shift Reports", href: "/miner/site-reports", icon: IconNotes },
  { label: "Team", href: "/miner/team", icon: IconUsersGroup },
  { label: "On-chain", href: "/miner/onchain", icon: IconOnchain },
  { label: "On-chain actions", href: "/miner/actions", icon: IconActions },
];

import { canSee, sectionOf, type Role } from "@/lib/roles";
import { SECTION_GROUPS } from "./SectionTabs";

export const navFor = (role: Role) => (role === "Owner" ? ownerNav : minerNav.filter((n) => canSee(role, sectionOf(n.href))));

/**
 * Live counters on the miner sidebar.
 * HQ: approvals waiting, frozen or held lots, open RMB directives.
 * Site manager: releases and recall requests to sign, shift reports returned by
 * the inspector, open directives at their sites, release orders and frozen lots.
 */
function useMinerBadges(): Record<string, number> {
  const s = useStore((x) => x);
  const me = useMe();
  if (me.role === "Owner") {
    const lotIds = new Set(s.lots.map((l) => l.id));
    return {
      "/miner/approvals": s.approvals.filter((a) => a.status === "Pending").length,
      "/miner/mineral-lots": s.quarantines.filter((q) => q.status === "Frozen" && lotIds.has(q.lotId)).length + s.lotChecks.filter((c) => c.status === "On hold").length,
      "/miner/inspections": s.directives.filter((d) => d.status === "Open" || d.status === "Fix rejected").length,
    };
  }
  if (me.role === "Site manager") {
    const sites = new Set(me.siteIds);
    const workers = new Set(s.workers.filter((w) => sites.has(w.siteId)).map((w) => w.id));
    const releases = pendingReleases(s, me.id).length;
    return {
      "/miner/approvals": releases + s.leaves.filter((l) => l.status === "Pending" && workers.has(l.workerId)).length,
      "/miner/site-reports": s.submissions.filter((x) => x.kind === "production" && x.status === "Rejected" && sites.has(x.siteId)).length,
      "/miner/inspections": s.directives.filter((d) => sites.has(d.siteId) && (d.status === "Open" || d.status === "Fix rejected")).length,
      "/miner/mineral-lots": releases + s.quarantines.filter((q) => q.status === "Frozen" && sites.has(q.siteId)).length,
    };
  }
  return {};
}
const parentOf = (pathname: string) => SECTION_GROUPS.find((g) => g.tabs.some((t) => pathname.startsWith(t.href)))?.tabs[0].href;
import { useMe, useStore } from "@/lib/store";
import { pendingReleases } from "@/lib/domain";

const STORAGE_KEY = "minenet.sidebar.collapsed";
/** The topbar's sidebar button dispatches this; the sidebar listens. */
export const SIDEBAR_TOGGLE = "minenet:sidebar-toggle";

/** Portal names, keyed by the portal's home route (sidebar subtitle + breadcrumb). */
export const PORTALS: Record<string, { workspace: string; portal: string }> = {
  "/miner": { workspace: "Miner workspace", portal: "Miner portal" },
  "/insurer": { workspace: "Insurer workspace", portal: "Insurer portal" },
  "/supply": { workspace: "Supply chain workspace", portal: "Supply chain" },
  "/compliance": { workspace: "Compliance workspace", portal: "Compliance" },
  "/customs": { workspace: "RRA customs workspace", portal: "Customs" },
  "/regulator": { workspace: "Regulator workspace", portal: "Regulator" },
  "/inspector": { workspace: "Inspector workspace", portal: "Inspector" },
  "/transporter": { workspace: "Transporter workspace", portal: "Transporter" },
  "/trade": { workspace: "Trade workspace", portal: "Trade & Commerce" },
  "/warehouse": { workspace: "Warehouse workspace", portal: "Warehouse" },
  "/admin": { workspace: "Admin workspace", portal: "Admin" },
};

/** "Miner portal / Mineral Lots": the portal name and the nav entry the path sits under. */
export function crumbFor(nav: NavItem[], home: string, pathname: string): [string, string] {
  const portal = PORTALS[home]?.portal ?? "MineNet";
  if (pathname.startsWith(`${home}/settings`)) return [portal, "Settings"];
  if (pathname.startsWith(`${home}/support`)) return [portal, "Support"];
  const hit = flatNav(nav)
    .filter((n) => (n.href === home ? pathname === home : pathname.startsWith(n.href)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const parent = !hit && home === "/miner" ? parentOf(pathname) : undefined;
  return [portal, hit?.label ?? nav.find((n) => n.href === parent)?.label ?? "Overview"];
}

const SEEN_KEY = "minenet.badges.seen";
const SEEN_EVENT = "minenet:badges-seen";
const readSeen = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}");
  } catch {
    return {};
  }
};

/** Same rule the sidebar uses to highlight an entry. */
export const isActive = (href: string, home: string, pathname: string) => (href === home ? pathname === home : pathname.startsWith(href));

/**
 * Menu badges show only what is new since the page was last opened.
 * Opening a page stores its current count as seen; when the count later
 * drops, the seen mark drops with it, so the next new item shows again.
 * Returns the number to show per entry (0 hides the badge).
 */
export function useNewBadges(nav: NavItem[], home: string, pathname: string): (n: NavItem) => number {
  const [seen, setSeen] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    const load = () => setSeen(readSeen());
    load();
    window.addEventListener(SEEN_EVENT, load);
    window.addEventListener("storage", load);
    return () => (window.removeEventListener(SEEN_EVENT, load), window.removeEventListener("storage", load));
  }, []);
  const counts = nav.map((n) => `${n.href}:${n.badge ?? 0}`).join("|");
  useEffect(() => {
    if (!seen) return;
    const next = { ...seen };
    let changed = false;
    for (const n of nav) {
      if (n.badge === undefined) continue; // no counter on this entry (e.g. the miner mobile menu)
      const count = n.badge ?? 0;
      const mark = next[n.href] ?? 0;
      if ((isActive(n.href, home, pathname) && mark !== count) || mark > count) {
        next[n.href] = count;
        changed = true;
      }
    }
    if (!changed) return;
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {
      /* private mode: badges still clear for this visit */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncs the stored marks with the page just opened
    setSeen(next);
    window.dispatchEvent(new Event(SEEN_EVENT));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `counts` stands in for the badge numbers in `nav`
  }, [counts, pathname, home, seen]);
  // Until the stored marks load, show nothing rather than flash old counts.
  return (n) => (seen ? Math.max(0, (n.badge ?? 0) - (seen[n.href] ?? 0)) : 0);
}

/** `items`/`home` let other portals (e.g. the insurer) reuse the sidebar. */
export function Sidebar({ items, home = "/miner" }: { items?: NavItem[]; home?: string } = {}) {
  const me = useMe();
  const badges = useMinerBadges();
  const nav = items ?? navFor(me.role).map((n) => ({ ...n, badge: badges[n.href] }));
  const pathname = usePathname();
  const fresh = useNewBadges(nav, home, pathname);
  const [collapsed, setCollapsed] = useState(false);
  const [filter, setFilter] = useState("");
  const router = useRouter();
  // The portal's only search box: filters this menu and finds records (registered by the topbar).
  const search = usePortalSearch(home);
  const hits = hitsFor(search, filter);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    // Moving to another page clears the search.
    setSeenPath(pathname);
    setFilter("");
  }
  // Width animation only after the saved state is applied, so a reload
  // doesn't visibly slide the sidebar closed.
  const [animate, setAnimate] = useState(false);

  // Remember the choice between visits.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration
    setCollapsed(localStorage.getItem(STORAGE_KEY) === "1");
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const onToggle = () =>
      setCollapsed((c) => {
        localStorage.setItem(STORAGE_KEY, c ? "0" : "1");
        return !c;
      });
    window.addEventListener(SIDEBAR_TOGGLE, onToggle);
    return () => window.removeEventListener(SIDEBAR_TOGGLE, onToggle);
  }, []);

  const toggle = () => window.dispatchEvent(new Event(SIDEBAR_TOGGLE));
  const t = filter.trim().toLowerCase();
  const match = (n: NavItem) => n.label.toLowerCase().includes(t);
  const shown = t ? nav.filter((n) => match(n) || n.children?.some(match)) : nav;
  // Pages Enter can open: a group stands for its pages, never for itself.
  const shownHrefs = shown.flatMap((n) => (n.children ? (t && !match(n) ? n.children.filter(match) : n.children) : [n]).map((x) => x.href));
  // Groups the person opened or closed by hand; otherwise a group is open while one of its pages is.
  const [groupOpen, setGroupOpen] = useState<Record<string, boolean>>({});
  const workspace = PORTALS[home]?.workspace ?? "Workspace";

  const footLink = (href: string, label: string, Icon: TablerIcon) => {
    const active = pathname.startsWith(href);
    return (
      <Link
        href={href}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        className={`flex items-center gap-3 rounded-xl py-2.5 text-sm transition-colors ${collapsed ? "justify-center px-0" : "px-3"} ${active ? "bg-primary-soft font-semibold text-[#1F5B3A]" : "text-ink/65 hover:bg-[#f4f7f5] hover:text-ink"}`}
      >
        <Icon className={collapsed ? "size-[22px]" : "size-[18px]"} stroke={1.8} />
        {!collapsed && label}
      </Link>
    );
  };

  return (
    <aside
      className={`sticky top-0 flex h-[calc(100dvh/var(--app-zoom,1))] shrink-0 flex-col self-start overflow-hidden border-r border-gray-100 bg-white pt-5 pb-4 ${animate ? "transition-[width] duration-300 ease-out" : ""} ${
        collapsed ? "w-[76px] px-2.5" : "w-[260px] px-4"
      }`}
    >
      {/* Brand: mark + name + workspace, as on the landing-page previews */}
      {collapsed ? (
        <button onClick={toggle} aria-label="Open sidebar" title="Open sidebar" className="group relative mx-auto grid size-12 place-items-center rounded-xl hover:bg-page">
          <BrandLogo variant="mark" height={26} priority className="transition-opacity group-hover:opacity-0" />
          <IconLayoutSidebarLeftExpand className="absolute size-5 text-ink/70 opacity-0 transition-opacity group-hover:opacity-100" stroke={1.8} />
        </button>
      ) : (
        <Link href={home} aria-label="MineNet home" className="flex items-center gap-2.5 px-1">
          <BrandLogo variant="mark" height={30} priority />
          <span className="leading-tight">
            <span className="block text-[15px] font-bold">MineNet</span>
            <span className="block text-xs text-ink/50">{workspace}</span>
          </span>
        </Link>
      )}

      {/* Filters the menu below */}
      {collapsed ? (
        <button onClick={toggle} aria-label="Search the menu" title="Search the menu" className="mx-auto mt-5 grid size-10 place-items-center rounded-xl bg-page text-ink/50 hover:text-ink">
          <IconSearch className="size-[18px]" />
        </button>
      ) : (
        <label className="mt-5 flex h-10 items-center gap-2 rounded-xl bg-page px-3 text-sm text-ink/45">
          <IconSearch className="size-4 shrink-0" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setFilter("");
              if (e.key === "Enter") {
                const first = hits[0]?.href ?? shownHrefs[0];
                if (first) router.push(first);
              }
            }}
            placeholder={search?.hint ?? "Search here…"}
            aria-label="Search the menu"
            className="w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-ink/40"
          />
        </label>
      )}

      <nav className="-mx-1 mt-4 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {shown.map((item) => {
          const { label, href, icon: Icon, children } = item;
          const badge = fresh(item);
          const childActive = !!children?.some((c) => pathname.startsWith(c.href));
          const active = children ? false : href === home ? pathname === href : pathname.startsWith(href) || (!items && me.role === "Owner" && parentOf(pathname) === href);
          const expanded = !collapsed && !!children && (groupOpen[href] ?? (childActive || (!!t && children.some(match))));
          const kids = t && children && !match(item) ? children.filter(match) : children;
          return (
            <div key={href}>
              <div className="relative flex items-center">
                {children && !collapsed ? (
                  <button
                    onClick={() => setGroupOpen((g) => ({ ...g, [href]: !expanded }))}
                    aria-expanded={expanded}
                    className={`flex flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm leading-tight transition-colors ${
                      childActive ? "font-semibold text-[#1F5B3A] hover:bg-[#f4f7f5]" : "text-ink/65 hover:bg-[#f4f7f5] hover:text-ink"
                    }`}
                  >
                    <Icon className="size-[18px] shrink-0" stroke={1.8} />
                    <span className="flex-1 truncate">{label}</span>
                    <IconChevronDown className={`size-4 shrink-0 text-ink/50 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
                  </button>
                ) : (
                  <Link
                    href={children ? children[0].href : href}
                    title={collapsed ? label : undefined}
                    aria-label={collapsed ? (badge ? `${label} (${badge})` : label) : undefined}
                    className={`relative flex flex-1 items-center gap-3 rounded-xl py-2.5 text-sm leading-tight transition-colors ${collapsed ? "justify-center px-0" : "px-3"} ${
                      active || childActive ? "bg-primary-soft font-semibold text-[#1F5B3A]" : "text-ink/65 hover:bg-[#f4f7f5] hover:text-ink"
                    }`}
                  >
                    <Icon className={collapsed ? "size-[22px] shrink-0" : "size-[18px] shrink-0"} stroke={1.8} />
                    {!collapsed && <span className="flex-1 truncate">{label}</span>}
                    {!!badge && (
                      <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-[#1F5B3A] px-1.5 text-[11px] leading-none font-semibold text-white ${collapsed ? "absolute top-0.5 right-1" : ""}`}>
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                  </Link>
                )}
              </div>
              {expanded && kids && (
                <ul className="my-1 ml-[22px] space-y-0.5 border-l border-gray-200 pl-2.5">
                  {kids.map((c) => {
                    const on = pathname.startsWith(c.href);
                    const CIcon = c.icon;
                    const cBadge = fresh(c);
                    return (
                      <li key={c.href}>
                        <Link
                          href={c.href}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] leading-tight transition-colors ${on ? "bg-primary-soft font-semibold text-[#1F5B3A]" : "text-ink/60 hover:bg-[#f4f7f5] hover:text-ink"}`}
                        >
                          <CIcon className="size-4 shrink-0" stroke={1.8} />
                          <span className="flex-1 truncate">{c.label}</span>
                          {!!cBadge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#1F5B3A] px-1.5 text-[11px] font-semibold text-white">{cBadge}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        {t && hits.length > 0 && !collapsed && (
          <div className="mt-3 border-t border-gray-100 pt-3">
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-ink/45 uppercase">Records</p>
            {hits.map((h) => {
              const HIcon = h.icon ?? IconSearch;
              return (
                <Link key={h.href + h.label} href={h.href} className="flex items-start gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-[#f4f7f5]">
                  <HIcon className="mt-0.5 size-4 shrink-0 text-[#1F5B3A]" stroke={1.8} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{h.label}</span>
                    {h.sub && <span className="block truncate text-xs text-ink/50">{h.sub}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
        {shown.length === 0 && hits.length === 0 && <p className="px-3 py-2 text-sm text-ink/50">Nothing matches “{filter}”.</p>}
      </nav>

      <div className="space-y-0.5 border-t border-gray-100 pt-3">
        {footLink(`${home}/settings`, "Settings", IconSettings)}
        {footLink(`${home}/support`, "Support", IconHeadphones)}
        {!collapsed && (
          <button onClick={toggle} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink/50 hover:bg-[#f4f7f5] hover:text-ink">
            <IconLayoutSidebarLeftCollapse className="size-[18px]" stroke={1.8} /> Collapse
          </button>
        )}
      </div>
    </aside>
  );
}
