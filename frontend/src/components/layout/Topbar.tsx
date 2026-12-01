"use client";

import { AccountMenu } from "./AccountMenu";
import { isMinerNotice } from "@/lib/insurer";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  IconBell,
  IconBox,
  IconClipboardList,
  IconFileText,
  IconPick,
  IconShieldCheck,
  IconWallet,
  IconBuildingStore,
  IconMapPin,
  IconUsers,
} from "@tabler/icons-react";
import { Popover } from "@/components/ui";
import { update, useMe, useStore } from "@/lib/store";
import { noticeIcon } from "@/components/noticeIcon";
import { TopbarCrumb, iconBtnClass, topbarClass } from "./TopbarCrumb";
import { registerSearch } from "./portalSearch";

const placeholders: Record<string, string> = {
  "/miner/inspections": "Search requests, lots, or inspectors...",
  "/miner/marketplace": "Search minerals, buyers or locations...",
  "/miner/payments": "Search transactions, buyers, or workers...",
};

const noopSubscribe = () => () => {};

export function Topbar() {
  const pathname = usePathname();
  const placeholder = placeholders[pathname] ?? "Search lots, sites, workers…";
  const allNotices = useStore((s) => s.notices);
  const notices = useMemo(() => allNotices.filter(isMinerNotice), [allNotices]);
  const orgName = useStore((s) => s.org.name);
  const me = useMe();
  // Saved notices live in the browser: count them only after mount so the server HTML matches.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const unread = mounted ? notices.filter((n) => !n.read).length : 0;
  const markRead = (id: string) => update((s) => ({ notices: s.notices.map((n) => (n.id === id ? { ...n, read: true } : n)) }));

  const data = useStore((s) => s);

  // Searches everything in the portal; the sidebar's search box (the only one) shows the hits.
  useEffect(
    () =>
      registerSearch("/miner", {
        hint: placeholder,
        find: (q) => {
          const t = q.toLowerCase();
          const has = (...v: (string | undefined)[]) => v.some((x) => x?.toLowerCase().includes(t));
          const site = (id: string) => data.sites.find((x) => x.id === id)?.name ?? id;
          return [
            ...data.lots.filter((l) => has(l.id, l.mineral)).map((l) => ({ icon: IconBox, label: l.id, sub: `Lot · ${l.mineral} · ${l.status}`, href: `/miner/mineral-lots/${l.id}` })),
            ...data.sites.filter((s) => has(s.name, s.district, s.licence, s.manager)).map((s) => ({ icon: IconMapPin, label: s.name, sub: `Site · ${s.district}`, href: `/miner/mining-sites/${s.id}` })),
            ...data.shafts.filter((s) => has(s.id, s.name)).map((s) => ({ icon: IconPick, label: s.name, sub: `Shaft · ${site(s.siteId)}`, href: `/miner/mine-shafts/${s.id}` })),
            ...data.workers.filter((w) => has(w.name, w.id, w.category)).map((w) => ({ icon: IconUsers, label: w.name, sub: `Worker · ${w.id} · ${site(w.siteId)}`, href: `/miner/workers/${w.id}` })),
            ...data.inspections.filter((i) => has(i.id, i.lotId, i.inspector, i.type)).map((i) => ({ icon: IconShieldCheck, label: i.id, sub: `Inspection · ${i.type} · ${i.status}`, href: `/miner/inspections/${i.id}` })),
            ...data.requests.filter((r) => has(r.id, r.buyer, r.mineral, r.city)).map((r) => ({ icon: IconBuildingStore, label: r.buyer, sub: `Buyer request · ${r.mineral}`, href: `/miner/marketplace/requests/${r.id}` })),
            ...data.offers.filter((o) => has(o.id, o.lotId)).map((o) => ({ icon: IconBuildingStore, label: o.id, sub: `Offer · ${o.lotId} · ${o.status}`, href: `/miner/marketplace/offers/${o.id}` })),
            ...data.records.filter((r) => has(r.id)).map((r) => ({ icon: IconClipboardList, label: r.id, sub: `Extraction record · ${r.mineral} · ${site(r.siteId)}`, href: `/miner/extraction-records?q=${r.id}` })),
            ...data.txns.filter((x) => has(x.id, x.party, x.ref)).map((x) => ({ icon: IconWallet, label: x.party, sub: `Payment · ${x.id} · ${x.status}`, href: `/miner/payments?q=${encodeURIComponent(x.id)}` })),
            ...data.docs.filter((d) => has(d.name, d.number)).map((d) => ({ icon: IconFileText, label: d.name, sub: `Document · ${d.number}`, href: `/miner/documents?q=${encodeURIComponent(d.number)}` })),
          ];
        },
      }),
    [data, placeholder],
  );

  return (
    <header className={topbarClass}>
      <TopbarCrumb />
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 lg:gap-3">
      <div className="flex shrink-0 items-center gap-2 lg:gap-3">
        <Popover
          align="right"
          panelClass="w-80"
          trigger={(_, toggle) => (
            <button
              onClick={toggle}
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className={iconBtnClass}
            >
              <IconBell className="size-[18px]" stroke={1.9} />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-semibold text-white">
                  {unread}
                </span>
              )}
            </button>
          )}
        >
          {(close) => (
            <>
              <p className="flex items-center justify-between px-3 pt-2 pb-1 text-sm font-semibold">
                Notifications
                {unread > 0 && <span className="text-xs font-normal text-ink/60">{unread} unread</span>}
              </p>
              {notices.slice(0, 5).map((n) => {
                const Icon = noticeIcon[n.kind];
                return (
                  <Link key={n.id} href={n.href} onClick={() => (markRead(n.id), close())} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-page">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft">
                      <Icon className="size-4 text-accent" />
                    </span>
                    <span className="flex-1">
                      <span className={`block text-sm ${n.read ? "text-ink/70" : "font-medium"}`}>{n.text}</span>
                      <span className="block text-xs text-ink/50">{n.date}</span>
                    </span>
                    {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />}
                  </Link>
                );
              })}
              {unread > 0 && (
                <button onClick={() => (update((s) => ({ notices: s.notices.map((n) => (isMinerNotice(n) ? { ...n, read: true } : n)) })), close())} className="mt-1 block w-full border-t border-gray-100 px-3 pt-2.5 pb-1.5 text-center text-sm font-medium text-accent hover:underline">
                  Mark all as read
                </button>
              )}
            </>
          )}
        </Popover>

        <AccountMenu name={me.name} subtitle={`${me.role} · ${orgName}`} home="/miner" />
      </div>
      </div>
    </header>
  );
}
