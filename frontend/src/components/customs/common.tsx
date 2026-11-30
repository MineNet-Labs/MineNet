"use client";

import { useMemo } from "react";
import { IconBarcode, IconCertificate, IconCoin, IconHome, IconHistory, IconPackageExport, IconPlaneDeparture, IconLicense } from "@tabler/icons-react";
import { MenuItem, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { update, useStore } from "@/lib/store";
import { CUSTOMS_AUDIENCE, OPEN_STAGES, caseOf, customsMe, stageOf, type Stage } from "@/lib/customs";

export const customsNav: NavItem[] = [
  { label: "Customs Dashboard", href: "/customs", icon: IconHome },
  { label: "Export Consignments", href: "/customs/consignments", icon: IconPackageExport },
  { label: "Origin Certificates", href: "/customs/certificates", icon: IconCertificate },
  { label: "Tag & Seal Scan", href: "/customs/tags", icon: IconBarcode },
  { label: "Royalties & Valuation", href: "/customs/valuation", icon: IconCoin },
  { label: "Border Exit", href: "/customs/exit", icon: IconPlaneDeparture },
  { label: "Audit & Seizure Log", href: "/customs/audit", icon: IconHistory },
];

export const CRUMB = { icon: IconLicense, label: "RRA CUSTOMS" };

/** The officer signed in and every export declaration with its customs file and stage. */
export function useCustoms() {
  const state = useStore((s) => s);
  return useMemo(() => {
    const me = customsMe(state);
    const rows = state.declarations
      .filter((d) => d.status !== "Draft")
      .map((d) => {
        const c = caseOf(state, d.id);
        return { d, c, stage: stageOf(d, c) };
      });
    return { state, me, rows, log: state.customsLog };
  }, [state]);
}

function useBadges(): Record<string, number> {
  const { rows } = useCustoms();
  return {
    "/customs/consignments": rows.filter((r) => r.stage === "New" || r.stage === "Under review").length,
    "/customs/tags": rows.filter((r) => OPEN_STAGES.includes(r.stage) && r.c && !r.c.tagScan).length,
    "/customs/exit": rows.filter((r) => r.stage === "Cleared").length,
  };
}

export function CustomsSidebar() {
  const badges = useBadges();
  return <Sidebar items={customsNav.map((n) => ({ ...n, badge: badges[n.href] }))} home="/customs" />;
}

export function CustomsTopbar() {
  const { state, me } = useCustoms();
  const badges = useBadges();
  return (
    <PortalTopbar
      nav={customsNav.map((n) => ({ ...n, badge: badges[n.href] }))}
      home="/customs"
      name={me.name}
      role={`Customs officer · ${me.station} · ${me.badge}`}
      audience={CUSTOMS_AUDIENCE}
      searchHint="Search declaration, lot, tag or AWB…"
      onSearch={(q) => `/customs/consignments?q=${encodeURIComponent(q)}`}
      menu={(close) => (
        <>
          <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: customs officer</p>
          {state.customsOfficers.map((o) => (
            <MenuItem key={o.id} active={o.id === me.id} onClick={() => (close(), update(() => ({ customsSessionId: o.id })), toast(`Now signed in as ${o.name}`, "info"))}>
              {o.name} <span className="text-xs text-ink/50">· {o.station}</span>
            </MenuItem>
          ))}
        </>
      )}
    />
  );
}

export const stageTone: Record<Stage, BadgeTone> = {
  New: "neutral",
  "Under review": "pending",
  "Documents requested": "neutral",
  "Physical inspection": "pending",
  "On hold": "danger",
  Seized: "danger",
  Cleared: "success",
  Exported: "success",
};
export const StageBadge = ({ stage }: { stage: Stage }) => <StatusBadge tone={stageTone[stage]}>{stage === "Exported" ? "Cleared & exported" : stage}</StatusBadge>;
export const siteNameOf = (sites: { id: string; name: string }[], id: string) => sites.find((s) => s.id === id)?.name ?? "Unknown origin";
