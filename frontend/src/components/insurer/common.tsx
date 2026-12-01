"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconBell,
  IconBuildingCommunity,
  IconChartBar,
  IconChevronDown,
  IconFileCertificate,
  IconHome,
  IconInbox,
  IconMapPin,
  IconReceipt2,
  IconRefresh,
  IconUsersGroup,
} from "@tabler/icons-react";
import { MenuItem, Popover, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { TopbarCrumb, iconBtnClass, topbarClass } from "@/components/layout/TopbarCrumb";
import { noticeIcon } from "@/components/noticeIcon";
import type { ClaimStatus, PolicyStatus } from "@/lib/data";
import { insurerAudience } from "@/lib/insurer";
import { claimableIncidents, coverRequests } from "@/lib/cover";
import { resetData, update, useStore } from "@/lib/store";

export const insurerNav: NavItem[] = [
  { label: "Overview", href: "/insurer", icon: IconHome },
  { label: "Cover Requests", href: "/insurer/requests", icon: IconInbox },
  { label: "Policies", href: "/insurer/policies", icon: IconFileCertificate },
  { label: "Insured Roster & Cargo", href: "/insurer/roster", icon: IconUsersGroup },
  { label: "Claims", href: "/insurer/claims", icon: IconAlertTriangle },
  { label: "Clients", href: "/insurer/clients", icon: IconBuildingCommunity },
  { label: "Risk & Exposure", href: "/insurer/risk", icon: IconMapPin },
  { label: "Premiums & Billing", href: "/insurer/billing", icon: IconReceipt2 },
  { label: "Reports", href: "/insurer/reports", icon: IconChartBar },
];

/**
 * Live counts for the insurer's queues: cover requests (lots to quote and newly
 * onboarded workers waiting for cover) and claims (filed claims, incidents not yet
 * assessed, incident claims under review).
 */
export function useInsurerBadges(): Record<string, number> {
  const { state, policies, claims } = useInsurer();
  const requests = policies.filter((p) => p.status === "Requested").length + coverRequests(state, state.insurerSessionId).length;
  const assessed = new Set(state.incidentClaims.map((c) => c.incidentId));
  const toClaim = state.insurerSessionId === "isange" ? claimableIncidents(state).filter((i) => !assessed.has(i.id)).length : 0;
  const open = claims.filter((c) => c.status === "Filed").length + state.incidentClaims.filter((c) => c.insurerId === state.insurerSessionId && c.status === "Under review").length + toClaim;
  return { "/insurer/requests": requests, "/insurer/claims": open };
}

export function InsurerSidebar() {
  const badges = useInsurerBadges();
  return <Sidebar items={insurerNav.map((n) => ({ ...n, badge: badges[n.href] }))} home="/insurer" />;
}

export const policyTone: Record<PolicyStatus, BadgeTone> = { Requested: "blue", Quoted: "pending", Active: "success", Expired: "neutral", Declined: "danger" };
export const claimTone: Record<ClaimStatus, BadgeTone> = { Filed: "pending", Approved: "success", Rejected: "danger" };
export const PolicyBadge = ({ status }: { status: PolicyStatus }) => (
  <StatusBadge tone={policyTone[status]}>{status === "Requested" ? "To quote" : status === "Quoted" ? "Quote sent" : status}</StatusBadge>
);

/** The insurer using the portal, and everything that belongs to it. */
export function useInsurer() {
  const state = useStore((s) => s);
  return useMemo(() => {
    const me = state.parties.find((p) => p.id === state.insurerSessionId) ?? state.parties.find((p) => p.kind === "Insurer")!;
    const policies = state.policies.filter((p) => p.insurerId === me.id);
    const ids = new Set(policies.map((p) => p.id));
    const claims = state.claims.filter((c) => ids.has(c.policyId));
    const notices = state.notices.filter((n) => n.audience === insurerAudience(me.id));
    return { state, me, policies, claims, notices };
  }, [state]);
}

export function InsurerTopbar() {
  const router = useRouter();
  const { state, me, notices } = useInsurer();
  const unread = notices.filter((n) => !n.read).length;
  const markRead = (id: string) => update((s) => ({ notices: s.notices.map((n) => (n.id === id ? { ...n, read: true } : n)) }));

  return (
    <header className={topbarClass}>
      <TopbarCrumb nav={insurerNav} home="/insurer" />
      <div className="ml-auto hidden min-w-0 text-right lg:block">
        <p className="truncate text-sm font-semibold">{me.name}</p>
        <p className="truncate text-xs text-ink/60">Insurer · {me.regulator} licence {me.licence}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2 lg:gap-3">
        <Popover
          align="right"
          panelClass="w-80"
          trigger={(_, toggle) => (
            <button onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className={iconBtnClass}>
              <IconBell className="size-[18px]" stroke={1.9} />
              {unread > 0 && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-semibold text-white">{unread}</span>}
            </button>
          )}
        >
          {(close) => (
            <>
              <p className="px-3 pt-2 pb-1 text-sm font-semibold">Notifications</p>
              {notices.slice(0, 5).map((n) => {
                const Icon = noticeIcon[n.kind];
                return (
                  <Link key={n.id} href={n.href} onClick={() => (markRead(n.id), close())} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-page">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft"><Icon className="size-4 text-accent" /></span>
                    <span className="flex-1"><span className={`block text-sm ${n.read ? "text-ink/70" : "font-medium"}`}>{n.text}</span><span className="block text-xs text-ink/50">{n.date}</span></span>
                  </Link>
                );
              })}
              {notices.length === 0 && <p className="px-3 py-3 text-sm text-ink/60">No notifications.</p>}
              {unread > 0 && <button onClick={() => (update((s) => ({ notices: s.notices.map((n) => (n.audience === insurerAudience(me.id) ? { ...n, read: true } : n)) })), close())} className="mt-1 block w-full border-t border-gray-100 px-3 pt-2.5 pb-1.5 text-center text-sm font-medium text-accent hover:underline">Mark all as read</button>}
            </>
          )}
        </Popover>
        <Popover
          align="right"
          panelClass="w-72"
          trigger={(_, toggle) => (
            <button onClick={toggle} aria-label="Account menu" className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white py-1 pr-2.5 pl-1">
              <span className="grid size-8 place-items-center rounded-full bg-[#1F5B3A] text-xs font-semibold text-white">{me.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <IconChevronDown className="size-4 text-ink/60" />
            </button>
          )}
        >
          {(close) => (
            <>
              <p className="px-3 pt-2 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: signed in as</p>
              {state.parties.filter((p) => p.kind === "Insurer").map((p) => (
                <MenuItem key={p.id} active={p.id === me.id} onClick={() => (close(), update(() => ({ insurerSessionId: p.id })), toast(`Now viewing as ${p.name}`, "info"))}>{p.name}</MenuItem>
              ))}
              <div className="mt-1 border-t border-gray-100 pt-1">
                <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/miner"))}>Miner portal (demo)</MenuItem>
                <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/supply"))}>Supply chain portal (demo)</MenuItem>
                <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/compliance"))}>Compliance portal (demo)</MenuItem>
                <MenuItem icon={IconArrowBackUp} onClick={() => (close(), router.push("/trade"))}>Trade & Commerce portal (demo)</MenuItem>
                <MenuItem
                  icon={IconRefresh}
                  onClick={async () => {
                    close();
                    if (await confirmAction({ title: "Reset demo data?", message: "All changes are replaced by the original sample data.", confirmLabel: "Reset", tone: "danger" })) {
                      resetData();
                      toast("Demo data reset", "info");
                    }
                  }}
                >
                  Reset demo data
                </MenuItem>
              </div>
            </>
          )}
        </Popover>
      </div>
    </header>
  );
}
