"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  IconAlertTriangle, IconBox, IconCircleCheck, IconCircleX, IconBuildingWarehouse, IconCalculator, IconCertificate, IconChartBar, IconClipboardCheck, IconFileText,
  IconHome, IconLayoutGrid, IconReceipt, IconShieldCheck, IconTruckDelivery, IconTruckLoading, IconUmbrella, IconUserCheck, IconUsers,
} from "@tabler/icons-react";
import { Card, CardTitle, MenuItem, StatusBadge, ViewAll, type BadgeTone } from "@/components/ui";
import type { NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { useStore } from "@/lib/store";
import {
  PERMISSIONS, WH_AUDIENCE, WH_NAME, can, docState, me, runWarehouseRules, viewAs,
  type CaseStatus, type CountStatus, type InboundStatus, type InvoiceStatus, type ReceiptStatus, type ReleaseStatus, type WhAction, type WhClaimStatus, type WhLotStatus,
} from "@/lib/warehouse";

export const warehouseNav: NavItem[] = [
  { label: "Overview", href: "/warehouse", icon: IconHome },
  { label: "Receiving", href: "/warehouse/receiving", icon: IconTruckDelivery },
  { label: "Stock", href: "/warehouse/stock", icon: IconBox },
  { label: "Storage Bays", href: "/warehouse/bays", icon: IconLayoutGrid },
  { label: "Releases", href: "/warehouse/releases", icon: IconTruckLoading },
  { label: "Holds & Cases", href: "/warehouse/discrepancies", icon: IconAlertTriangle },
  { label: "Stock Counts", href: "/warehouse/counts", icon: IconClipboardCheck },
  { label: "Receipts", href: "/warehouse/receipts", icon: IconReceipt },
  { label: "Depositors", href: "/warehouse/depositors", icon: IconUserCheck },
  { label: "Storage Fees", href: "/warehouse/billing", icon: IconCalculator },
  { label: "Inspections", href: "/warehouse/inspections", icon: IconShieldCheck },
  { label: "Documents", href: "/warehouse/documents", icon: IconCertificate },
  { label: "Insurance", href: "/warehouse/insurance", icon: IconUmbrella },
  { label: "Team", href: "/warehouse/team", icon: IconUsers },
  { label: "Reports", href: "/warehouse/reports", icon: IconChartBar },
];

export const CRUMB = { icon: IconBuildingWarehouse, label: "WAREHOUSE" };

export function WarehouseTopbar() {
  const s = useStore((x) => x);
  const m = me(s);
  return (
    <PortalTopbar
      nav={warehouseNav}
      home="/warehouse"
      name={m.name}
      role={`${m.role} · ${WH_NAME}`}
      audience={WH_AUDIENCE}
      searchHint="Search lot, release, receipt, case…"
      onSearch={(q) => {
        const v = q.toUpperCase();
        if (v.startsWith("REL")) return `/warehouse/releases/${v}`;
        if (v.startsWith("INB")) return `/warehouse/receiving/${v}`;
        if (v.startsWith("WR")) return `/warehouse/receipts?q=${v}`;
        if (v.startsWith("DSC")) return `/warehouse/discrepancies?q=${v}`;
        return `/warehouse/stock/${v}`;
      }}
      menu={(close) => (
        <>
          <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: view as</p>
          {s.whStaff.filter((x) => x.active).map((x) => (
            <MenuItem key={x.id} icon={IconUsers} onClick={() => (close(), viewAs(x.id))}>{x.name} · {x.role}{x.id === s.whMe ? " ✓" : ""}</MenuItem>
          ))}
        </>
      )}
    />
  );
}

/** Runs the automatic rules on every visit and every minute. */
export function WarehouseRules() {
  useEffect(() => {
    runWarehouseRules();
    const t = setInterval(runWarehouseRules, 60_000);
    return () => clearInterval(t);
  }, []);
  return null;
}

/** Warehouse pages use dates relative to today, so they render in the browser only. */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one flip after mount
  useEffect(() => setReady(true), []);
  return ready ? <>{children}</> : <div className="h-64 animate-pulse rounded-[22px] bg-white" />;
}

/** Whether the current person may do something (for disabling buttons). */
export const useCan = (a: WhAction) => useStore((s) => can(s, a));
export const permHint = (a: WhAction) => `Needs: ${PERMISSIONS[a].roles.join(", ")}`;

/* ---------------------------------------------------------- status tones */

export const lotTone: Record<WhLotStatus, BadgeTone> = { Available: "success", Reserved: "blue", "On hold": "pending", Quarantined: "danger", Released: "neutral" };
export const inboundTone: Record<InboundStatus, BadgeTone> = { Expected: "blue", Received: "success", Disputed: "danger" };
export const releaseTone: Record<ReleaseStatus, BadgeTone> = { Requested: "pending", Released: "success", Rejected: "danger" };
export const receiptTone: Record<ReceiptStatus, BadgeTone> = { Active: "success", Pledged: "pending", Released: "neutral", Cancelled: "neutral" };
export const caseTone: Record<CaseStatus, BadgeTone> = { Open: "danger", Investigating: "pending", Resolved: "success", Escalated: "blue" };
export const countTone: Record<CountStatus, BadgeTone> = { Scheduled: "blue", Counted: "pending", Approved: "success" };
export const invoiceTone: Record<InvoiceStatus, BadgeTone> = { Unpaid: "pending", Paid: "success", Overdue: "danger", Waived: "neutral" };
export const claimTone: Record<WhClaimStatus, BadgeTone> = { Draft: "neutral", Submitted: "pending", Approved: "success", Rejected: "danger" };
export const docTone = (expires: string): BadgeTone => ({ Valid: "success", Expiring: "pending", Expired: "danger" } as const)[docState(expires)];

export { StatusBadge };
export { TH } from "@/components/widgets";

/** Latest warehouse activity. */
export function WhActivityFeed({ limit = 5, title = "Recent Activity" }: { limit?: number; title?: string }) {
  const rows = useStore((s) => s.whActivity);
  return (
    <Card className="p-5">
      <CardTitle action={rows.length > limit ? <ViewAll href="/warehouse/reports?tab=Activity" /> : undefined}>{title}</CardTitle>
      <ul className="mt-4 space-y-3 border-l-2 border-gray-100 pl-4 text-sm">
        {rows.slice(0, limit).map((a, i) => (
          <li key={a.id} className="relative">
            <i className={`absolute top-1.5 -left-[21px] size-2.5 rounded-full ${i % 2 ? "bg-accent" : "bg-[#1F5B3A]"}`} />
            {a.href ? <Link href={a.href} className="hover:text-[#1F5B3A]">{a.text}</Link> : <p>{a.text}</p>}
            <p className="text-xs text-ink/60">{a.date} · {a.by}</p>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink/60">No activity yet.</li>}
      </ul>
    </Card>
  );
}

/** A labelled value in a detail grid. */
export const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div><p className="text-xs text-ink/55">{label}</p><p className="mt-0.5 font-medium">{children}</p></div>
);

/** Back link used on detail pages. */
export const BackLink = ({ href, label }: { href: string; label: string }) => (
  <div className="pl-2">
    <Link href={href} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium shadow-sm hover:bg-page">← {label}</Link>
  </div>
);

/** Capacity bar coloured at the 80% and 95% warnings. */
export function CapBar({ pct }: { pct: number }) {
  const c = pct >= 95 ? "bg-danger" : pct >= 80 ? "bg-accent" : "bg-[#1F5B3A]";
  return <span className="block h-2 rounded-full bg-gray-100"><span className={`block h-2 rounded-full ${c}`} style={{ width: `${Math.min(100, pct)}%` }} /></span>;
}

/** A pass / fail line in a checklist. */
export const Check = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
  <li className="flex items-start gap-2">
    {ok ? <IconCircleCheck className="mt-0.5 size-5 shrink-0 text-[#1F5B3A]" /> : <IconCircleX className="mt-0.5 size-5 shrink-0 text-danger" />}
    <span>{children}</span>
  </li>
);

export { IconFileText };
