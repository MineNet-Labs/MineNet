"use client";

import Link from "next/link";
import { IconBox, IconCertificate, IconChartBar, IconFileText, IconFolder, IconHome, IconMapPin, IconRosetteDiscountCheck, IconShieldCheck } from "@tabler/icons-react";
import { Card, CardTitle, StatusBadge, ViewAll, type BadgeTone } from "@/components/ui";
import type { NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { useStore } from "@/lib/store";
import { CO_AUDIENCE, ME, type CaseStatus, type CoActivity, type CoArea, type CoDocStatus, type CoInspectionStatus, type Compliance, type FacilityStatus, type Priority, type VerifyStatus } from "@/lib/compliance";

export const complianceNav: NavItem[] = [
  { label: "Overview", href: "/compliance", icon: IconHome },
  { label: "Auditor Queue", href: "/compliance/inspections", icon: IconShieldCheck },
  { label: "Verification", href: "/compliance/verification", icon: IconRosetteDiscountCheck },
  { label: "Third-party Audits", href: "/compliance/audits", icon: IconCertificate },
  { label: "Compliance Cases", href: "/compliance/cases", icon: IconFileText },
  { label: "Audit & Traceability", href: "/compliance/audit", icon: IconBox },
  { label: "Sites & Facilities", href: "/compliance/sites", icon: IconMapPin },
  { label: "Documents", href: "/compliance/documents", icon: IconFolder },
  { label: "Reports", href: "/compliance/reports", icon: IconChartBar },
];

export const CRUMB = { icon: IconShieldCheck, label: "COMPLIANCE & OVERSIGHT" };

export function ComplianceTopbar() {
  return (
    <PortalTopbar
      nav={complianceNav}
      home="/compliance"
      name={ME}
      role="Auditor"
      audience={CO_AUDIENCE}
      searchHint="Search lot ID, shipment, case…"
      onSearch={(q) => {
        const v = q.toUpperCase();
        if (v.startsWith("INSP")) return `/compliance/inspections/${v}`;
        if (v.startsWith("VER")) return `/compliance/verification/${v}`;
        if (v.startsWith("CC-")) return `/compliance/cases/${v}`;
        if (v.startsWith("FAC")) return `/compliance/sites/${v}`;
        return `/compliance/audit?lot=${encodeURIComponent(v)}`;
      }}
    />
  );
}

/* --------------------------------------------------------------- tones */

export const priorityTone: Record<Priority, BadgeTone> = { High: "danger", Medium: "pending", Low: "success" };
export const inspTone: Record<CoInspectionStatus, BadgeTone> = { Pending: "pending", Scheduled: "success", "In Progress": "blue", Completed: "success", Overdue: "danger" };
export const verTone: Record<VerifyStatus, BadgeTone> = { Pending: "pending", "In Review": "blue", Approved: "success", Rejected: "danger" };
export const caseTone: Record<CaseStatus, BadgeTone> = { "Pending Review": "pending", "Action Required": "pending", Escalated: "danger", "Due Today": "success", Resolved: "success", Closed: "neutral" };
export const facTone: Record<FacilityStatus, BadgeTone> = { Operational: "success", "Under Review": "pending", Suspended: "danger" };
export const complianceTone: Record<Compliance, BadgeTone> = { Compliant: "success", "Requires Attention": "pending", "Non-Compliant": "danger" };
export const docTone: Record<CoDocStatus, BadgeTone> = { Verified: "success", "Pending Review": "pending", Expired: "danger", Archived: "neutral" };
const tagTone: Record<CoActivity["tag"], BadgeTone> = { Completed: "success", Verified: "success", Approved: "success", Pending: "pending", Info: "blue", Review: "pending", Flagged: "danger" };

export const Pri = ({ p }: { p: Priority }) => <StatusBadge tone={priorityTone[p]}>{p}</StatusBadge>;

/** Recent decisions and events, optionally for one area. */
export function CoActivityCard({ area, title = "Recent Activity", limit = 3, showActor = false }: { area?: CoArea | CoArea[]; title?: string; limit?: number; showActor?: boolean }) {
  const all = useStore((s) => s.coActivity);
  const areas = area ? (Array.isArray(area) ? area : [area]) : null;
  const rows = all.filter((a) => !areas || areas.includes(a.area));
  return (
    <Card className="p-5">
      <CardTitle action={rows.length > limit ? <ViewAll href={`/compliance/reports?tab=Report History&log=1${areas ? `&area=${areas.join(",")}` : ""}`} /> : undefined}>{title}</CardTitle>
      <ul className="mt-4 space-y-3 border-l-2 border-gray-100 pl-4 text-sm">
        {rows.slice(0, limit).map((a, i) => (
          <li key={a.id} className="relative flex flex-wrap items-start justify-between gap-2">
            <i className={`absolute top-1.5 -left-[21px] size-2.5 rounded-full ${i % 2 ? "bg-accent" : "bg-[#1F5B3A]"}`} />
            <span className="min-w-0 flex-1">
              <span className="block">{a.text}</span>
              <span className="text-xs text-ink/60">{a.date}{showActor ? ` · ${a.actor}` : ""}</span>
            </span>
            <StatusBadge tone={tagTone[a.tag]}>{a.tag}</StatusBadge>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink/60">No activity yet.</li>}
      </ul>
    </Card>
  );
}

/** A record ID that links to wherever it lives. */
export function RefLink({ id }: { id: string }) {
  const href = id.startsWith("FAC") ? `/compliance/sites/${id}` : id.startsWith("CC-") ? `/compliance/cases/${id}` : id.startsWith("INSP") ? `/compliance/inspections/${id}` : `/compliance/audit?lot=${id}`;
  return <Link href={href} className="font-medium text-[#1F5B3A] hover:underline">{id}</Link>;
}

