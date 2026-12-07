"use client";

import { useMemo, useState } from "react";
import { GROUP_INSURER } from "@/lib/coverData";
import { IconAlertTriangle, IconLock, IconSearch, IconShieldCheck, IconTruck, IconUsersGroup } from "@tabler/icons-react";
import { PageHeader, StatusBadge, type BadgeTone } from "@/components/ui";
import { KpiRow, KpiTile, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { useInsurer } from "@/components/insurer/common";
import { fmtNum } from "@/lib/data";
import { siteName } from "@/lib/store";
import { UNDERGROUND, coverOf, transitCerts, workerPremium, type CoverStatus } from "@/lib/cover";

const coverTone: Record<CoverStatus, BadgeTone> = { Active: "success", Requested: "pending", Declined: "danger", Ending: "neutral", Ended: "neutral" };
const coverText: Record<CoverStatus, string> = { Active: "Covered", Requested: "Awaiting cover", Declined: "Declined", Ending: "Ends this cycle", Ended: "Ended" };

/**
 * The searchable insured roster and cargo: verified worker headcount per site
 * (so a company cannot under-declare workers to pay less) and the active
 * goods-in-transit certificates linked to waybills.
 */
export default function InsuredRosterPage() {
  const { state, me } = useInsurer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<CoverStatus | "">("");
  const mine = me.id === GROUP_INSURER;

  const rows = useMemo(() => state.workers.map((w) => ({ w, c: coverOf(state, w) })), [state]);
  const sites = [...new Set(state.workers.map((w) => w.siteId))];
  const perSite = sites
    .map((id) => {
      const verified = state.workers.filter((w) => w.siteId === id && w.status === "Active").length;
      const covered = rows.filter((r) => r.w.siteId === id && r.c.status === "Active").length;
      const declared = state.coverDeclarations[id] ?? 0;
      return { id, verified, covered, declared, gap: verified - declared };
    })
    .filter((x) => x.verified || x.declared)
    .sort((a, b) => b.gap - a.gap);
  const certs = transitCerts(state);
  const active = certs.filter((c) => c.status === "Active");
  const needle = q.trim().toLowerCase();
  const shown = rows.filter(({ w, c }) => (!status || c.status === status) && (!needle || `${w.id} ${w.name} ${w.category} ${siteName(state, w.siteId)}`.toLowerCase().includes(needle)));
  const underDeclared = perSite.filter((x) => x.gap > 0);

  if (!mine) {
    return (
      <>
        <PageHeader title="Insured Roster & Cargo" subtitle="Worker headcount and goods-in-transit certificates under your group policies." />
        <Panel icon={IconUsersGroup} title="No group policies">
          <PanelEmpty>{me.name} holds no group worker or transit cover for MineNet clients yet. Lot policies are under Policies.</PanelEmpty>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Insured Roster & Cargo" subtitle={`Verified worker headcount and goods-in-transit certificates for ${state.org.name}. Premiums are billed on this roster, not on the declared numbers.`} />

      <KpiRow>
        <KpiTile icon={IconShieldCheck} label="Covered workers" value={rows.filter((r) => r.c.status === "Active").length} hint={`${rows.filter((r) => r.c.status === "Active" && UNDERGROUND.has(r.w.category)).length} underground`} />
        <KpiTile icon={IconLock} label="Awaiting cover" value={rows.filter((r) => r.c.status === "Requested").length} hint="Blocked from underground entry" alert={rows.some((r) => r.c.status === "Requested")} href="/insurer/requests" />
        <KpiTile icon={IconAlertTriangle} label="Under-declared sites" value={underDeclared.length} hint={underDeclared.length ? `${underDeclared.reduce((n, x) => n + x.gap, 0)} workers not declared` : "Declarations match"} alert={underDeclared.length > 0} />
        <KpiTile icon={IconTruck} label="Cargo in transit" value={active.length} hint={`USD ${fmtNum(active.reduce((n, c) => n + c.sumInsuredUsd, 0))} insured`} />
      </KpiRow>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel icon={IconUsersGroup} title="Headcount by site" count={underDeclared.length} urgent={underDeclared.length > 0}>
          <ul className="divide-y divide-gray-100">
            {perSite.map((x) => (
              <li key={x.id} className="px-5 py-3 text-sm">
                <p className="flex items-center justify-between gap-2">
                  <span className="font-medium">{siteName(state, x.id)}</span>
                  {x.gap > 0 ? <StatusBadge tone="danger">{x.gap} undeclared</StatusBadge> : <StatusBadge tone="success" dot={false}>Matches</StatusBadge>}
                </p>
                <p className="mt-0.5 text-ink/60">
                  Declared {x.declared} · verified on roster {x.verified} · covered {x.covered}
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-2" icon={IconShieldCheck} title="Worker roster" count={shown.length}>
          <div className="flex flex-wrap gap-3 border-b border-gray-100 px-5 py-3">
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-gray-200 px-4">
              <IconSearch className="size-4 text-ink/50" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, worker ID, role or site" aria-label="Search the roster" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(["", "Active", "Requested", "Ending", "Ended"] as const).map((k) => (
                <button key={k || "all"} onClick={() => setStatus(k)} className={`rounded-full px-3.5 py-2 text-sm font-medium ${status === k ? "bg-[#1F5B3A] text-white" : "border border-gray-200 hover:bg-page"}`}>
                  {k ? coverText[k] : "All"}
                </button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? (
            <PanelEmpty>No workers match.</PanelEmpty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-head">
                  <tr>{["Worker", "Site", "Role", "Underground", "Premium / month", "Cover"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {shown.map(({ w, c }) => (
                    <tr key={w.id} className="border-t border-gray-100">
                      <td className="px-4 py-3 font-medium">{w.name}<span className="block text-xs font-normal text-ink/55">{w.id}</span></td>
                      <td className="px-4">{siteName(state, w.siteId)}</td>
                      <td className="px-4">{w.category}</td>
                      <td className="px-4">{UNDERGROUND.has(w.category) ? (c.status === "Active" ? "Cleared" : <span className="text-danger">Blocked</span>) : "Surface"}</td>
                      <td className="px-4 tabular-nums">RWF {fmtNum(workerPremium(w))}</td>
                      <td className="px-4">
                        <StatusBadge tone={coverTone[c.status]}>{coverText[c.status]}</StatusBadge>
                        {c.status === "Ending" && <span className="block text-xs text-ink/55">until {c.endsOn}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <Panel icon={IconTruck} title="Goods-in-transit certificates" count={active.length}>
        {certs.length === 0 ? (
          <PanelEmpty>No shipments yet. A certificate is issued automatically when a transporter picks up a lot.</PanelEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-head">
                <tr>{["Certificate", "Waybill", "Lot", "Route", "Vehicle", "Sum insured", "Premium", "Status"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {certs.map((c) => (
                  <tr key={c.id} className="border-t border-gray-100">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{c.id}</td>
                    <td className="px-4 font-mono text-xs">{c.waybill}</td>
                    <td className="px-4">{c.lotId}<span className="block text-xs text-ink/55">{c.mineral}</span></td>
                    <td className="max-w-[260px] truncate px-4" title={c.route}>{c.route}</td>
                    <td className="px-4 font-mono text-xs">{c.plate}</td>
                    <td className="px-4 tabular-nums">USD {fmtNum(c.sumInsuredUsd)}</td>
                    <td className="px-4 tabular-nums">USD {fmtNum(c.premiumUsd)}</td>
                    <td className="px-4">{c.status === "Active" ? <StatusBadge tone="success">In transit</StatusBadge> : <StatusBadge tone="neutral">Closed · delivered</StatusBadge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
