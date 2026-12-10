"use client";

import { IconSignature as IconActions } from "@tabler/icons-react";

import { IconLink as IconOnchain } from "@tabler/icons-react";
import Image from "next/image";
import Link from "next/link";
import { mineralPhoto } from "@/lib/images";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  IconArrowRight,
  IconArrowsExchange,
  IconBox,
  IconBuildingStore,
  IconChartBar,
  IconChevronDown,
  IconFileText,
  IconFileDescription,
  IconHome,
  IconList,
  IconMessages,
  IconSearch,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import { Card, MenuItem, Popover, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { Sparkline } from "@/components/ui/charts";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { withConfirm } from "@/components/ui/Confirm";
import { update, useStore } from "@/lib/store";
import { ME_ORG, TRADE_AUDIENCE, type ContractStatus, type ListingStatus, type OfferStatus, type OrderStatus, type PayState, type RequestStatus } from "@/lib/trade";

export const tradeNav: NavItem[] = [
  { label: "Overview", href: "/trade", icon: IconHome },
  { label: "Marketplace", href: "/trade/marketplace", icon: IconBuildingStore },
  { label: "My Listings", href: "/trade/listings", icon: IconList },
  { label: "Buyer Requests", href: "/trade/requests", icon: IconFileDescription },
  { label: "Offers & Negotiations", href: "/trade/offers", icon: IconMessages },
  { label: "B2B Contracts", href: "/trade/contracts", icon: IconFileText },
  { label: "Orders & Transactions", href: "/trade/orders", icon: IconBox },
  { label: "Payments & Settlements", href: "/trade/payments", icon: IconWallet },
  { label: "Buyers & Sellers", href: "/trade/partners", icon: IconUsers },
  { label: "Trade Documents & Traceability", href: "/trade/documents", icon: IconFileText },
  { label: "Reports & Analytics", href: "/trade/reports", icon: IconChartBar },
  { label: "On-chain trading", href: "/trade/onchain", icon: IconOnchain },
  { label: "On-chain actions", href: "/trade/actions", icon: IconActions },
];

export function TradeTopbar() {
  const badges = useTradeBadges();
  const ws = useStore((s) => s.tradeWorkspace);
  const router = useRouter();
  const buyer = ws === "buyer";
  return (
    <PortalTopbar
      nav={tradeNav.map((n) => ({ ...n, badge: badges[n.href] }))}
      home="/trade"
      name={buyer ? "Buying desk" : "Sales desk"}
      role={buyer ? `Buyer · ${ME_ORG}` : `Seller · ${ME_ORG}`}
      audience={TRADE_AUDIENCE}
      searchHint="Search listings, contracts, orders or mineral lots…"
      onSearch={(q) => `/trade/reports/records?q=${encodeURIComponent(q)}`}
      menu={(close) => (
        <>
          <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Workspace</p>
          {(["seller", "buyer"] as const).map((w) => (
            <MenuItem
              key={w}
              icon={IconArrowsExchange}
              active={ws === w}
              onClick={() => {
                close();
                update(() => ({ tradeWorkspace: w }));
                toast(`Switched to the ${w} workspace`, "info");
                router.push("/trade");
              }}
            >
              {w === "seller" ? "Seller workspace" : "Buyer workspace"}
            </MenuItem>
          ))}
        </>
      )}
    />
  );
}

/* ---------------------------------------------------------------- badges */

/**
 * Live counts of what waits on this workspace: offers whose turn is ours,
 * contracts we still have to sign, orders that need a confirmation, a
 * receipt or a dispute answer.
 */
export function useTradeBadges(): Record<string, number> {
  const s = useStore((x) => x);
  const side = s.tradeWorkspace === "buyer" ? "buyer" : "seller";
  const offers = s.tradeOffers.filter((o) => (o.status === "Pending response" && o.direction === "received") || (o.status === "Countered" && o.versions.at(-1)?.by !== ME_ORG)).length;
  const contracts = s.contracts.filter((c) => (c.status === "Awaiting signatures" || c.status === "In review") && !c.signed[side]).length;
  const orders = s.orders.filter((o) => o.status === "Awaiting confirmation" || o.status === "Dispatched" || o.status === "Disputed").length;
  return { "/trade/offers": offers, "/trade/contracts": contracts, "/trade/orders": orders };
}

export function TradeSidebar() {
  const badges = useTradeBadges();
  return <Sidebar items={tradeNav.map((n) => ({ ...n, badge: badges[n.href] }))} home="/trade" />;
}

/** Reports & Analytics holds the analytics and the full trade record (one sidebar item). */
export function ReportsTabs({ active }: { active: "analytics" | "records" }) {
  const tab = (key: "analytics" | "records", href: string, label: string) => (
    <Link href={href} aria-current={active === key ? "page" : undefined} className={`rounded-full px-5 py-2 text-[15px] font-medium transition-colors ${active === key ? "bg-[#1F5B3A] text-white" : "text-ink/70 hover:bg-white"}`}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="Reports" className="flex w-fit gap-1 rounded-full bg-white/60 p-1 ring-1 ring-gray-200">
      {tab("analytics", "/trade/reports", "Analytics")}
      {tab("records", "/trade/reports/records", "Trade records")}
    </nav>
  );
}

/* ----------------------------------------------------------------- tones */

export const listingTone: Record<ListingStatus, BadgeTone> = { Published: "success", Reserved: "success", Paused: "pending", Draft: "neutral", Expired: "neutral", Withdrawn: "danger" };
export const requestTone: Record<RequestStatus, BadgeTone> = { Published: "success", "Receiving offers": "success", "Under negotiation": "pending", Closed: "neutral" };
export const offerTone: Record<OfferStatus, BadgeTone> = { "Pending response": "pending", Countered: "blue", Accepted: "success", Rejected: "danger", Expired: "neutral", Withdrawn: "neutral" };
export const contractTone: Record<ContractStatus, BadgeTone> = { Draft: "neutral", "In review": "pending", "Awaiting signatures": "pending", Active: "success", "Partially fulfilled": "pending", Fulfilled: "success", Disputed: "danger" };
export const orderTone: Record<OrderStatus, BadgeTone> = { "Awaiting confirmation": "pending", Confirmed: "success", Processing: "blue", "Partially fulfilled": "pending", Dispatched: "blue", Delivered: "success", Completed: "success", Disputed: "danger" };
export const payTone: Record<PayState, BadgeTone> = { Pending: "pending", Overdue: "pending", "Manual record": "pending", "Partially paid": "pending", Reconciled: "success", Adjustment: "neutral" };
export { StatusBadge };

/* ---------------------------------------------------------------- header */

export function TradeHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: React.ReactNode }) {
  const ws = useStore((s) => s.tradeWorkspace);
  return (
    <div className="flex flex-col gap-4 pl-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div>
        <p className="mb-1 text-[15px] font-medium text-accent">Trade &amp; Commerce <span className="mx-1.5">/</span> {ws === "buyer" ? "Buyer" : "Seller"} workspace</p>
        <h1>{title}</h1>
        <p className="mt-2 text-[17px] text-ink/80">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ stat card */

const SPARK = { violet: "#8B7CF6", green: "#1F5B3A", orange: "#F08A2C", red: "#EF4444" } as const;

/** Label, value, one-line note and a trend in the corner (as designed). */
export function TradeStat({ label, value, note, tone = "green", spark, href }: { label: string; value: React.ReactNode; note: React.ReactNode; tone?: keyof typeof SPARK; spark?: number[]; href?: string }) {
  const body = (
    <Card className="relative flex h-full items-end justify-between gap-2 overflow-hidden px-5 pt-5 pb-4 transition hover:shadow-[0_6px_28px_rgba(17,24,39,0.08)]">
      <div className="min-w-0">
        <p className="text-[15px] text-ink/80">{label}</p>
        <p className="mt-1 font-heading text-[30px] leading-tight font-bold text-ink">{value}</p>
        <p className="mt-1 text-[13px] text-ink/60">{note}</p>
      </div>
      {spark && spark.length > 1 && (
        <div className="-mr-5 -mb-4 shrink-0">
          <Sparkline values={spark} color={SPARK[tone]} width={96} height={46} />
        </div>
      )}
    </Card>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export const StatGrid = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;

/* ------------------------------------------------------------- filter bar */

/** The white tab strip above a table: plain labels, the active one green. */
export function FilterBar({ tabs, value, onChange, counts, extra }: { tabs: string[]; value: string; onChange: (t: string) => void; counts?: Record<string, number>; extra?: React.ReactNode }) {
  return (
    <Card className="flex flex-wrap items-center gap-x-7 gap-y-2 px-5 py-4">
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)} className={`text-[15px] whitespace-nowrap ${t === value ? "font-semibold text-[#1F5B3A]" : "text-ink/80 hover:text-ink"}`}>
          {t}
          {counts?.[t] !== undefined && <span className="ml-1.5">{counts[t]}</span>}
        </button>
      ))}
      {extra}
    </Card>
  );
}

/* ------------------------------------------------------------ table card */

export type SortKey<T> = { label: string; by: (a: T, b: T) => number };

/** Title, search, filter and sort, then the table. Returns the visible rows via children. */
export function useTableControls<T>(rows: T[], text: (r: T) => string, filters: { label: string; options: string[]; get: (r: T) => string }, sorts: SortKey<T>[], initial = "") {
  const [q, setQ] = useState(initial);
  const [f, setF] = useState("");
  const [sort, setSort] = useState(0);
  const t = q.trim().toLowerCase();
  const out = rows.filter((r) => (!t || text(r).toLowerCase().includes(t)) && (!f || filters.get(r) === f)).sort(sorts[sort]?.by ?? (() => 0));
  const controls = (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex h-9 items-center gap-2 rounded-full bg-page px-3">
        <IconSearch className="size-4 text-ink/60" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search records" className="w-36 bg-transparent text-sm outline-none placeholder:text-ink/50" />
      </label>
      <Popover
        align="right"
        trigger={(_, toggle) => (
          <button onClick={toggle} className={`flex items-center gap-1 text-sm ${f ? "font-medium text-[#1F5B3A]" : "text-ink/70"}`}>
            {f || filters.label} <IconChevronDown className="size-3.5" />
          </button>
        )}
      >
        {(close) => (
          <>
            <MenuItem active={!f} onClick={() => (setF(""), close())}>All</MenuItem>
            {filters.options.map((o) => <MenuItem key={o} active={f === o} onClick={() => (setF(o), close())}>{o}</MenuItem>)}
          </>
        )}
      </Popover>
      {sorts.length > 0 && (
        <Popover
          align="right"
          trigger={(_, toggle) => (
            <button onClick={toggle} className="flex items-center gap-1 text-sm text-ink/70">
              Sort <IconChevronDown className="size-3.5" />
            </button>
          )}
        >
          {(close) => sorts.map((s, i) => <MenuItem key={s.label} active={sort === i} onClick={() => (setSort(i), close())}>{s.label}</MenuItem>)}
        </Popover>
      )}
    </div>
  );
  return { rows: out, controls };
}

/** Grey header row like the designs. */
export const THead = ({ cols }: { cols: string[] }) => (
  <thead>
    <tr className="bg-page text-[13px] text-ink/70">
      {cols.map((c, i) => <th key={c} className={`px-3 py-3 font-normal ${i === 0 ? "rounded-l-xl" : ""} ${i === cols.length - 1 ? "rounded-r-xl" : ""}`}>{c}</th>)}
    </tr>
  </thead>
);

export const Td = ({ children, strong, className = "" }: { children: React.ReactNode; strong?: boolean; className?: string }) => (
  <td className={`px-3 py-3 ${strong ? "font-medium text-ink" : "text-ink/70"} ${className}`}>{children}</td>
);

/** A row that opens a record. */
export function RowLink({ href, children }: { href: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <tr onClick={() => router.push(href)} className="cursor-pointer border-b border-gray-100 text-[13px] last:border-0 hover:bg-page/60">
      {children}
    </tr>
  );
}

/** Info card at the bottom of list pages. */
export function NoteCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="font-sans text-lg font-semibold">{title}</h3>
      <div className="mt-3 text-sm text-ink/70">{children}</div>
    </Card>
  );
}

export const FOOTNOTE = <p className="pl-2 text-xs text-ink/50">USD unless stated • Africa/Kigali (UTC+02) • Commercial records do not transfer ownership or custody.</p>;

export function GoLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-1 text-sm font-medium text-[#1F5B3A] hover:underline ${className}`}>
      {children} <IconArrowRight className="size-4" />
    </Link>
  );
}

/* --------------------------------------------------------- mineral visual */

/** Photo of the mineral (ore sample). */
export function MineralArt({ mineral, className = "h-24" }: { mineral: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#e9ecef] ${className}`}>
      <Image src={mineralPhoto(mineral, 700)} alt={`${mineral} ore`} fill sizes="(min-width: 1280px) 360px, 100vw" className="object-cover" />
    </div>
  );
}

/** Ask first, then run `fn` (call it straight from a click handler). */
export const ask = (opts: Parameters<typeof withConfirm>[0], fn: () => void) => withConfirm(opts, fn)();

/** Who is on the other side of a deal, from the partner directory. */
export function CounterpartyCard({ name }: { name: string }) {
  const p = useStore((s) => s.partners.find((x) => x.name === name));
  const deals = useStore((s) => s.contracts.filter((c) => c.counterparty === name));
  return (
    <Card className="p-5">
      <h3 className="font-sans text-lg font-semibold">Counterparty</h3>
      <p className="mt-3 font-medium">{name}</p>
      {p ? (
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-ink/60">Status</dt><dd className={p.verified ? "text-[#1F5B3A]" : "text-accent"}>{p.verified ? "Verified" : "Pending verification"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink/60">Location</dt><dd>{p.city}, {p.country}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink/60">Contact</dt><dd>{p.contact}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink/60">Contracts with you</dt><dd>{deals.length}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-ink/60">Trading since</dt><dd>{p.since}</dd></div>
        </dl>
      ) : (
        <p className="mt-2 text-sm text-ink/60">Not in your partner directory yet.</p>
      )}
      {p && <a href={`mailto:${p.email}`} className="mt-4 block text-center text-sm font-medium text-[#1F5B3A] hover:underline">Email {p.contact.split(" ")[0]}</a>}
    </Card>
  );
}
