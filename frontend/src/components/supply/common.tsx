"use client";

import { IconSignature as IconActions } from "@tabler/icons-react";

import {
  IconBox,
  IconBuildingFactory2,
  IconFileText,
  IconHome,
  IconSettings,
  IconShieldCheck,
  IconTruck,
  IconUpload,
} from "@tabler/icons-react";
import { Card, CardTitle, StatusBadge, ViewAll, type BadgeTone } from "@/components/ui";
import type { NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { useStore } from "@/lib/store";
import { SUPPLY_AUDIENCE, type BatchStatus, type DeclStatus, type RefineStage, type ScArea, type ShipmentStatus, type StockStatus } from "@/lib/supply";

export const supplyNav: NavItem[] = [
  { label: "Overview", href: "/supply", icon: IconHome },
  { label: "Shipments", href: "/supply/shipments", icon: IconTruck },
  { label: "Inventory", href: "/supply/inventory", icon: IconBox },
  { label: "Processing", href: "/supply/processing", icon: IconSettings },
  { label: "Refinery", href: "/supply/refinery", icon: IconBuildingFactory2 },
  { label: "Export", href: "/supply/export", icon: IconUpload },
  { label: "Traceability", href: "/supply/traceability", icon: IconShieldCheck },
  { label: "Records & Reports", href: "/supply/reports", icon: IconFileText },
  { label: "On-chain actions", href: "/supply/actions", icon: IconActions },
];


export function SupplyTopbar() {
  return (
    <PortalTopbar
      nav={supplyNav}
      home="/supply"
      name="Supply chain operator"
      role="Supply Chain Operator"
      audience={SUPPLY_AUDIENCE}
      onSearch={(q) => `/supply/traceability?lot=${encodeURIComponent(q)}`}
    />
  );
}

/* ---------------------------------------------------------- status tones */

export const shipTone: Record<ShipmentStatus, BadgeTone> = { Pending: "neutral", Dispatched: "neutral", "In Transit": "success", Receiving: "blue", Delivered: "success", Delayed: "pending", Discrepancy: "danger" };
export const stockTone: Record<StockStatus, BadgeTone> = { Available: "success", "In Transit": "blue", Pending: "pending", Reserved: "neutral" };
export const batchTone: Record<BatchStatus, BadgeTone> = { Pending: "pending", "In Progress": "success", "Quality Check": "blue", Completed: "success", Rejected: "danger" };
export const refTone: Record<RefineStage, BadgeTone> = { Intake: "pending", Refining: "success", "Quality Testing": "blue", Refined: "success" };
export const declTone: Record<DeclStatus, BadgeTone> = { Draft: "neutral", Submitted: "pending", "Under Review": "blue", "Requires Action": "danger", Cleared: "success", Exported: "success" };

export { DonutLegend, GREEN, GREY, ORANGE, Pipeline, Progress, QuickActions, ShareBars, TH } from "@/components/widgets";

/** Latest supply chain activity, optionally for one area. */
export function ActivityFeed({ area, limit = 4, title = "Recent Activity" }: { area?: ScArea; limit?: number; title?: string }) {
  const all = useStore((s) => s.scActivity);
  const rows = all.filter((a) => !area || a.area === area);
  return (
    <Card className="p-5">
      <CardTitle action={rows.length > limit ? <ViewAll href={`/supply/reports?tab=Audit Logs${area ? `&area=${area}` : ""}`} /> : undefined}>{title}</CardTitle>
      <ul className="mt-4 space-y-3 border-l-2 border-gray-100 pl-4 text-sm">
        {rows.slice(0, limit).map((a, i) => (
          <li key={a.id} className="relative">
            <i className={`absolute top-1.5 -left-[21px] size-2.5 rounded-full ${i % 2 ? "bg-accent" : "bg-[#1F5B3A]"}`} />
            <p>{a.text}</p>
            <p className="text-xs text-ink/60">{a.date}</p>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink/60">No activity yet.</li>}
      </ul>
    </Card>
  );
}

export const kg = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} t` : `${n} kg`);
export const tonnes = (kgs: number) => `${(kgs / 1000).toFixed(1)} t`;
export { StatusBadge };
export { fmtT } from "@/lib/supply";
