"use client";

import { useMemo } from "react";
import {
  IconAlertOctagon,
  IconCalendarEvent,
  IconCertificate,
  IconChecklist,
  IconFileAnalytics,
  IconHelmet,
  IconHome,
  IconLink,
  IconRoute,
  IconScale,
  IconTool,
} from "@tabler/icons-react";
import { MenuItem, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { update, useStore } from "@/lib/store";
import { RMB_AUDIENCE, nowMs, regStatus, rmbMe, type DirectiveStatus, type FieldStatus, type RegStatus } from "@/lib/regulator";

export const regulatorNav: NavItem[] = [
  { label: "Regulatory Dashboard", href: "/regulator", icon: IconHome },
  { label: "Concessions & Licences", href: "/regulator/concessions", icon: IconCertificate },
  { label: "Field Inspections", href: "/regulator/inspections", icon: IconChecklist },
  { label: "Traceability & Royalties", href: "/regulator/traceability", icon: IconRoute },
  { label: "Workforce & Safety", href: "/regulator/workforce", icon: IconHelmet },
  { label: "Incidents & Alerts", href: "/regulator/incidents", icon: IconAlertOctagon },
  { label: "Verification Ledger", href: "/regulator/ledger", icon: IconLink },
  { label: "Schedule & Assignments", href: "/regulator/schedule", icon: IconCalendarEvent },
  { label: "Remediation (CAPA)", href: "/regulator/remediation", icon: IconTool },
  { label: "Statutory Reports", href: "/regulator/reports", icon: IconFileAnalytics },
];

export const CRUMB = { icon: IconScale, label: "RMB REGULATOR" };

/** The RMB inspector signed in, limited to the districts they are deployed to (InspectionRegistry). */
export function useRegulator() {
  const state = useStore((s) => s);
  return useMemo(() => {
    const me = rmbMe(state);
    const sites = state.sites.filter((x) => me.districts.includes(x.district));
    const ids = new Set(sites.map((x) => x.id));
    const mine = <T extends { siteId: string }>(rows: T[]) => rows.filter((r) => ids.has(r.siteId));
    return {
      state,
      me,
      sites,
      ids,
      reactivations: mine(state.reactivations),
      inspections: mine(state.fieldInspections),
      directives: mine(state.directives),
      quarantines: mine(state.quarantines),
      incidents: mine(state.incidents),
      lots: mine(state.lots),
      records: mine(state.records),
      caps: mine(state.caps),
      workforce: mine(state.siteWorkforce),
      anchors: mine(state.anchors),
      log: mine(state.rmbLog),
      status: (siteId: string) => regStatus(state, siteId),
    };
  }, [state]);
}

function useBadges(): Record<string, number> {
  const { reactivations, inspections, directives, state, me, ids } = useRegulator();
  const senior = me.rank === "Senior Regulator";
  // Seniors: recommendations to rule on and severe reports to review. Field inspectors: their own pending recommendations.
  const recs = state.rmbRecommendations.filter((r) => r.status === "Pending" && ids.has(r.siteId) && (senior || r.by === me.name)).length;
  const toReview = senior ? inspections.filter((i) => i.report && i.report.stage !== "Published").length : 0;
  return {
    "/regulator/reports": recs + toReview,
    "/regulator/concessions": reactivations.filter((r) => r.status === "Pending").length,
    "/regulator/inspections": inspections.filter((i) => i.status !== "Completed" && i.due < nowMs()).length,
    // Signed investigations received from site inspectors, still marked as new.
    "/regulator/incidents": state.notices.filter((n) => n.audience === RMB_AUDIENCE && !n.read && n.href.startsWith("/regulator/incidents")).length,
    "/regulator/remediation": directives.filter((d) => d.status === "Remediation submitted").length,
  };
}

export function RegulatorSidebar() {
  const badges = useBadges();
  return <Sidebar items={regulatorNav.map((n) => ({ ...n, badge: badges[n.href] }))} home="/regulator" />;
}

export function RegulatorTopbar() {
  const { state, me } = useRegulator();
  const badges = useBadges();
  return (
    <PortalTopbar
      nav={regulatorNav.map((n) => ({ ...n, badge: badges[n.href] }))}
      home="/regulator"
      name={me.name}
      role={`${me.rank} · ${me.title} · ${me.badge}`}
      audience={RMB_AUDIENCE}
      searchHint="Search site, lot, directive or inspection…"
      onSearch={(q) => {
        const v = q.toUpperCase();
        if (v.startsWith("LOT-") || v.startsWith("QRN")) return `/regulator/traceability?q=${encodeURIComponent(v)}`;
        if (v.startsWith("DIR")) return `/regulator/remediation?q=${encodeURIComponent(v)}`;
        if (v.startsWith("FI-")) return `/regulator/inspections?id=${encodeURIComponent(v)}`;
        if (v.startsWith("INC")) return `/regulator/incidents?q=${encodeURIComponent(v)}`;
        if (v.startsWith("0X") || v.startsWith("ANC")) return `/regulator/ledger?q=${encodeURIComponent(q)}`;
        return `/regulator/concessions?q=${encodeURIComponent(q)}`;
      }}
      menu={(close) => (
        <>
          <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: RMB inspector</p>
          {state.rmbInspectors.map((i) => (
            <MenuItem key={i.id} active={i.id === me.id} onClick={() => (close(), update(() => ({ rmbSessionId: i.id })), toast(`Now signed in as ${i.name}`, "info"))}>
              {i.name} <span className="text-xs text-ink/50">· {i.districts.length} districts</span>
            </MenuItem>
          ))}
        </>
      )}
    />
  );
}

/* ------------------------------------------------------------------ tones */

export const regTone: Record<RegStatus, BadgeTone> = { Active: "success", Suspended: "danger", "Pending reactivation": "pending", Dormant: "neutral" };
export const RegBadge = ({ status }: { status: RegStatus }) => <StatusBadge tone={regTone[status]}>{status}</StatusBadge>;
export const dirTone: Record<DirectiveStatus, BadgeTone> = { Open: "pending", "Remediation submitted": "blue", Verified: "success", "Fix rejected": "danger" };
export const fieldTone: Record<FieldStatus, BadgeTone> = { Scheduled: "blue", "In progress": "pending", Completed: "success" };
export const siteNameOf = (sites: { id: string; name: string }[], id: string) => sites.find((s) => s.id === id)?.name ?? id;
