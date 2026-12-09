"use client";

import { IconSignature as IconActions } from "@tabler/icons-react";

import { IconLink as IconOnchain } from "@tabler/icons-react";
import { useMemo } from "react";
import {
  IconActivity,
  IconAntenna,
  IconBell,
  IconBuildingBank,
  IconBuildingFactory,
  IconBuildingFactory2,
  IconBuildingStore,
  IconBuildingWarehouse,
  IconCertificate,
  IconClipboardCheck,
  IconCoins,
  IconFileSearch,
  IconHome,
  IconKey,
  IconPick,
  IconRubberStamp,
  IconShieldLock,
  IconTruck,
  IconUmbrella,
  IconUsersGroup,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { StatusBadge, type BadgeTone } from "@/components/ui";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { useStore } from "@/lib/store";
import { ADMIN_AUDIENCE, ROLE_PAGES, adminMe, networkActivity, type ParticipantStatus, type ProtocolRole, type RegulatorStatus } from "@/lib/admin";

export const ROLE_ICON: Record<ProtocolRole, TablerIcon> = {
  MINER: IconPick,
  REFINERY: IconBuildingFactory2,
  PROCESSOR: IconBuildingFactory,
  BUYER: IconBuildingStore,
  TRANSPORTER: IconTruck,
  WAREHOUSE: IconBuildingWarehouse,
  INSPECTOR: IconClipboardCheck,
  AUDITOR: IconFileSearch,
  CUSTOMS: IconRubberStamp,
  FINANCIER: IconCoins,
  INSURER: IconUmbrella,
  ACCREDITOR: IconCertificate,
  ORACLE: IconAntenna,
  REGULATOR: IconBuildingBank,
};

export const adminNav: NavItem[] = [
  { label: "Overview", href: "/admin", icon: IconHome },
  { label: "Regulators", href: "/admin/regulators", icon: IconBuildingBank },
  { label: "Roles & Authorities", href: "/admin/roles", icon: IconKey },
  {
    label: "Participants",
    href: "/admin/participants",
    icon: IconUsersGroup,
    children: ROLE_PAGES.map((r) => ({ label: r.plural, href: `/admin/participants/${r.slug}`, icon: ROLE_ICON[r.role] })),
  },
  { label: "Network setup (on-chain)", href: "/admin/network", icon: IconOnchain },
  { label: "Network Activity", href: "/admin/activity", icon: IconActivity },
  { label: "Notifications", href: "/admin/notifications", icon: IconBell },
  { label: "Protocol parameters", href: "/admin/protocol", icon: IconActions },
];

export const CRUMB = { icon: IconShieldLock, label: "PROTOCOL ADMIN" };

export const DAY_MS = 86_400_000;
export const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
export const fmtWhen = (ms: number) => {
  const h = (Date.now() - ms) / 3_600_000;
  if (h < 1) return "just now";
  if (h < 24) return `${Math.floor(h)} h ago`;
  if (h < 24 * 30) return `${Math.floor(h / 24)} d ago`;
  return fmtDate(ms);
};
export const shortHash = (h: string) => (h.length > 14 ? `${h.slice(0, 8)}…${h.slice(-4)}` : h);

export const regTone: Record<RegulatorStatus, BadgeTone> = { Active: "success", Revoked: "danger" };
export const partyTone: Record<ParticipantStatus, BadgeTone> = { Active: "success", Suspended: "danger" };

/** Days until a regulator's term ends (negative once it has ended). */
export const termDays = (termEnds: number) => Math.ceil((termEnds - Date.now()) / DAY_MS);
export function TermBadge({ termEnds }: { termEnds: number }) {
  const d = termDays(termEnds);
  return d < 0 ? <StatusBadge tone="danger">Term ended</StatusBadge> : d <= 30 ? <StatusBadge tone="pending">{d} days left</StatusBadge> : <span className="text-sm text-ink/60">{fmtDate(termEnds)}</span>;
}

export function useAdmin() {
  const state = useStore((s) => s);
  return useMemo(() => {
    const regulators = state.regulators;
    return {
      state,
      me: adminMe(state),
      regulators,
      active: regulators.filter((r) => r.status === "Active"),
      participants: state.participants,
      roles: state.roleConfig,
      notices: state.adminNotices.filter((n) => n.audience === ADMIN_AUDIENCE),
      activity: networkActivity(state),
    };
  }, [state]);
}

/** Things waiting on the admin: terms ending within 30 days, unread notifications. */
function useBadges(): Record<string, number> {
  const { active, notices } = useAdmin();
  return {
    "/admin/regulators": active.filter((r) => termDays(r.termEnds) <= 30).length,
    "/admin/notifications": notices.filter((n) => !n.read).length,
  };
}

export function AdminSidebar() {
  const badges = useBadges();
  return <Sidebar items={adminNav.map((n) => ({ ...n, badge: badges[n.href] }))} home="/admin" />;
}

export function AdminTopbar() {
  const { state, me } = useAdmin();
  const badges = useBadges();
  return (
    <PortalTopbar
      nav={adminNav.map((n) => ({ ...n, badge: badges[n.href] }))}
      home="/admin"
      name={me.name}
      role={`Protocol admin · multisig signer (${me.title})`}
      audience={ADMIN_AUDIENCE}
      noticeStore="adminNotices"
      searchHint="Search regulator, participant, role or tx…"
      onSearch={(q) => {
        const v = q.toUpperCase();
        if (v.startsWith("REG-")) return `/admin/regulators?q=${encodeURIComponent(v)}`;
        if (v.startsWith("P-")) {
          // Participants live on their role's page.
          const p = state.participants.find((x) => x.id === v);
          const slug = ROLE_PAGES.find((r) => r.role === p?.role)?.slug ?? "miners";
          return `/admin/participants/${slug}?q=${encodeURIComponent(v)}`;
        }
        if (state.roleConfig.some((c) => c.role === v)) return "/admin/roles";
        return `/admin/activity?q=${encodeURIComponent(q)}`;
      }}
    />
  );
}
