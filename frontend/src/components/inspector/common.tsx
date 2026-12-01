"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  IconAlertTriangle,
  IconBox,
  IconCalendarExclamation,
  IconCheck,
  IconCircleCheck,
  IconCircleX,
  IconClipboardCheck,
  IconClock,
  IconFirstAidKit,
  IconGauge,
  IconHistory,
  IconHome,
  IconLoader2,
  IconShieldCheck,
  IconShieldHalf,
  IconUserCheck,
} from "@tabler/icons-react";
import { MenuItem, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { update, useStore } from "@/lib/store";
import { INSP_AUDIENCE, fmtSla, inspectorMe, isUrgent, slaLeft, shortHash, type AttStatus, type ChainState, type Check, type EscalationStatus, type LotCheckStatus, type SubKind, type SubStatus } from "@/lib/inspector";

/** Core verification queues first, then monitoring & exceptions, then the audit log. */
export const inspectorNav: NavItem[] = [
  { label: "Dashboard", href: "/inspector", icon: IconHome },
  { label: "Production Reports", href: "/inspector/queue", icon: IconClipboardCheck },
  { label: "Lots, Weighing & QC", href: "/inspector/lots", icon: IconBox },
  { label: "Worker Onboarding", href: "/inspector/workers", icon: IconUserCheck },
  { label: "Extraction Caps", href: "/inspector/caps", icon: IconGauge },
  { label: "Auditor Escalations", href: "/inspector/escalations", icon: IconShieldHalf },
  { label: "Shift & Attendance", href: "/inspector/attendance", icon: IconCalendarExclamation },
  { label: "Incidents & Safety", href: "/inspector/incidents", icon: IconFirstAidKit },
  { label: "Inspection History", href: "/inspector/history", icon: IconHistory },
];

export const CRUMB = { icon: IconShieldCheck, label: "INTERNAL INSPECTOR" };

/**
 * The inspector signed in, limited to the sites their seat covers. Selectors
 * return stored slices; the filtering happens here once per change.
 */
export function useInspector() {
  const state = useStore((s) => s);
  return useMemo(() => {
    const me = inspectorMe(state);
    const ids = new Set(me.siteIds);
    const mine = <T extends { siteId: string }>(rows: T[]) => rows.filter((r) => ids.has(r.siteId));
    const subs = mine(state.submissions);
    return {
      state,
      me,
      sites: state.sites.filter((x) => ids.has(x.id)),
      subs,
      reports: subs.filter((x) => x.kind === "production"),
      hires: subs.filter((x) => x.kind === "worker"),
      lotChecks: mine(state.lotChecks),
      escalations: mine(state.escalations),
      attendance: mine(state.attAnomalies),
      log: mine(state.inspLog),
      caps: mine(state.caps),
      incidents: mine(state.incidents),
    };
  }, [state]);
}

/** Live counts for the nav badges: what is waiting on the inspector. */
function useBadges(): Record<string, number> {
  const { state, reports, hires, lotChecks, escalations, attendance, incidents } = useInspector();
  return {
    "/inspector/queue": reports.filter((x) => x.status === "Pending").length,
    "/inspector/lots": lotChecks.filter((x) => x.status === "Pending").length,
    "/inspector/workers": hires.filter((x) => x.status === "Pending").length,
    "/inspector/escalations": escalations.filter((x) => x.status === "Evidence requested").length,
    "/inspector/attendance": attendance.filter((x) => x.status === "Open").length,
    "/inspector/incidents": incidents.filter((i) => !state.incidentReviews.find((r) => r.incidentId === i.id)?.signedOff).length,
  };
}

export function InspectorSidebar() {
  const badges = useBadges();
  return <Sidebar items={inspectorNav.map((n) => ({ ...n, badge: badges[n.href] }))} home="/inspector" />;
}

export function InspectorTopbar() {
  const { state, me } = useInspector();
  const badges = useBadges();
  return (
    <PortalTopbar
      nav={inspectorNav.map((n) => ({ ...n, badge: badges[n.href] }))}
      home="/inspector"
      name={me.name}
      role={`Internal inspector · ${me.siteIds.length} sites`}
      audience={INSP_AUDIENCE}
      searchHint="Search report, worker, lot or escalation ID…"
      onSearch={(q) => {
        const v = q.toUpperCase();
        if (v.startsWith("QC-") || v.startsWith("LOT-")) return `/inspector/lots?q=${encodeURIComponent(v)}`;
        if (v.startsWith("WRK-ON")) return `/inspector/workers/${encodeURIComponent(v)}`;
        if (v.startsWith("ESC")) return `/inspector/escalations?q=${encodeURIComponent(v)}`;
        if (v.startsWith("INC")) return `/inspector/incidents?q=${encodeURIComponent(v)}`;
        if (v.startsWith("ATT")) return `/inspector/attendance?q=${encodeURIComponent(v)}`;
        if (v.startsWith("LOG") || v.startsWith("0X")) return `/inspector/history?q=${encodeURIComponent(q)}`;
        return `/inspector/queue?q=${encodeURIComponent(v)}`;
      }}
      menu={(close) => (
        <>
          <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: inspector seat</p>
          {state.inspectors.map((i) => (
            <MenuItem key={i.id} active={i.id === me.id} onClick={() => (close(), update(() => ({ inspectorSessionId: i.id })), toast(`Now signed in as ${i.name}`, "info"))}>
              {i.name}
            </MenuItem>
          ))}
        </>
      )}
    />
  );
}

/* ------------------------------------------------------------------ tones */

export const subTone: Record<SubStatus, BadgeTone> = { Pending: "pending", Approved: "success", Rejected: "danger", Flagged: "neutral" };
export const lotTone: Record<LotCheckStatus, BadgeTone> = { Pending: "pending", Cleared: "success", "On hold": "neutral", Rejected: "danger" };
export const escTone: Record<EscalationStatus, BadgeTone> = { "With auditor": "neutral", "Evidence requested": "pending", Upheld: "danger", Released: "success" };
export const attTone: Record<AttStatus, BadgeTone> = { Open: "pending", Confirmed: "success", Excluded: "danger", Flagged: "neutral" };

/** Status words as the inspector reads them. */
export const subLabel = (s: SubStatus, kind: SubKind) => (s === "Flagged" ? "With auditor" : s === "Rejected" ? "Returned" : s === "Approved" && kind === "worker" ? "Verified" : s);

export const siteNameOf = (sites: { id: string; name: string }[], id: string) => sites.find((s) => s.id === id)?.name ?? id;

/** Time left before an item breaches its review window. */
export function SlaBadge({ at, kind }: { at: number; kind: SubKind | "lot" }) {
  const late = slaLeft(at, kind) < 0;
  return (
    <StatusBadge tone={late ? "danger" : isUrgent(at, kind) ? "pending" : "neutral"} icon={IconClock}>
      {fmtSla(at, kind)}
    </StatusBadge>
  );
}

/** On-chain anchoring state: never shown as confirmed while still pending. */
export function ChainBadge({ state, hash }: { state: ChainState; hash?: string }) {
  return state === "pending" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[13px] font-medium text-accent">
      <IconLoader2 className="size-4 animate-spin" /> Anchoring…
    </span>
  ) : (
    <span title={hash} className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 font-mono text-[12px] font-medium text-[#1F6B3A]">
      <IconCheck className="size-3.5" stroke={3} /> {hash ? shortHash(hash) : "Confirmed"}
    </span>
  );
}

const checkIcon = { ok: IconCircleCheck, warn: IconAlertTriangle, fail: IconCircleX };
const checkClass = { ok: "text-[#1F6B3A]", warn: "text-accent", fail: "text-danger" };

/** Auto-validation results shown beside the evidence. */
export function CheckList({ checks }: { checks: Check[] }) {
  const fails = checks.filter((c) => c.state === "fail").length;
  const warns = checks.filter((c) => c.state === "warn").length;
  return (
    <div>
      <p className="flex items-center justify-between text-sm font-semibold">
        Auto-validation
        <span className={`text-xs font-medium ${fails ? "text-danger" : warns ? "text-accent" : "text-[#1F6B3A]"}`}>
          {fails ? `${fails} failed` : warns ? `${warns} to review` : "All checks passed"}
        </span>
      </p>
      <ul className="mt-3 space-y-2.5">
        {checks.map((c) => {
          const Icon = checkIcon[c.state];
          return (
            <li key={c.label} className="flex gap-3">
              <Icon className={`mt-0.5 size-5 shrink-0 ${checkClass[c.state]}`} stroke={2} />
              <span className="min-w-0 text-sm">
                <span className="block font-medium">{c.label}</span>
                <span className="block text-ink/65">{c.note}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const KIND_ICON = { production: IconClipboardCheck, worker: IconUserCheck } as const;

/** Signed weight difference, coloured by the 0.5% warning and 2% on-chain limit. */
export function Variance({ v }: { v: number }) {
  const pct = Math.abs(v) * 100;
  const cls = pct > 2 ? "text-danger" : pct > 0.5 ? "text-accent" : "text-[#1F6B3A]";
  return <span className={`font-medium ${cls}`}>{v >= 0 ? "+" : "−"}{pct.toFixed(2)}%</span>;
}

const noopSubscribe = () => () => {};
/**
 * Renders the pages only in the browser. Review deadlines and "3 h ago" depend
 * on the clock, so server HTML would never match; the data is local anyway.
 */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return mounted ? <>{children}</> : <div className="h-64 animate-pulse rounded-[22px] bg-white" />;
}
