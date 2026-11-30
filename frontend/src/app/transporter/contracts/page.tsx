"use client";

import { useState } from "react";
import { IconClock, IconEyeOff, IconFileText, IconRoute, IconShieldCheck } from "@tabler/icons-react";
import { PageHeader, StatusBadge } from "@/components/ui";
import { KpiRow, KpiTile, Panel } from "@/components/ui/RoleCards";
import { CRUMB, DispatcherOnly, useTransport } from "@/components/transporter/common";
import { fmtNum } from "@/lib/data";
import { daysUntil } from "@/lib/transport";

/**
 * Hauling agreements with mining companies: rate per ton, minimum charge, SLA
 * window, cargo cover and authorised routes. Freight terms only: the value of
 * the minerals carried is never shown to the transporter.
 */
export default function ContractsRatesPage() {
  const { state, dispatcher } = useTransport();
  const [nowMs] = useState(() => Date.now());
  if (!dispatcher) return <DispatcherOnly area="Contracts & Rates" />;

  const rows = state.haulContracts.map((c) => {
    const left = daysUntil(c.validTo, nowMs);
    return { c, left, status: left < 0 ? "Expired" : left <= 45 ? "Renewal due" : "Active" };
  });
  const active = rows.filter((r) => r.status !== "Expired");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Contracts & Rates" subtitle="Your hauling agreements with mining companies: freight rates, delivery windows, cargo cover and authorised routes." />

      <KpiRow>
        <KpiTile icon={IconFileText} label="Active agreements" value={active.length} hint={`${rows.length - active.length} expired`} />
        <KpiTile icon={IconRoute} label="Authorised routes" value={active.reduce((n, r) => n + r.c.routes.length, 0)} hint="Trips outside them are flagged" />
        <KpiTile icon={IconClock} label="Renewals due" value={rows.filter((r) => r.status === "Renewal due").length} hint="Within 45 days" alert={rows.some((r) => r.status === "Renewal due")} />
        <KpiTile icon={IconShieldCheck} label="Highest cargo cover" value={`USD ${fmtNum(Math.max(0, ...active.map((r) => r.c.cargoCoverUsd)))}`} hint="Per shipment" />
      </KpiRow>

      <Panel icon={IconFileText} title="Hauling agreements" count={active.length}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-head">
              <tr>{["Agreement", "Lane", "Rate per ton", "Minimum charge", "Delivery window", "Cargo cover", "Valid", "Status"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map(({ c, left, status }) => (
                <tr key={c.id} className="border-t border-gray-100 align-top">
                  <td className="px-4 py-3.5 font-medium">{c.id}<span className="block text-xs font-normal text-ink/55">{c.client}</span></td>
                  <td className="max-w-[300px] px-4 py-3.5">
                    {c.from} → {c.to}
                    {c.routes.map((r) => (
                      <span key={r} className="mt-0.5 block text-xs text-ink/55">Route: {r}</span>
                    ))}
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">RWF {fmtNum(c.ratePerTonRwf)}</td>
                  <td className="px-4 py-3.5 tabular-nums">RWF {fmtNum(c.minChargeRwf)}</td>
                  <td className="px-4 py-3.5">{c.slaHours} h from pickup</td>
                  <td className="px-4 py-3.5 tabular-nums">USD {fmtNum(c.cargoCoverUsd)}<span className="block text-xs text-ink/55">{c.insurer}</span></td>
                  <td className="px-4 py-3.5">{c.validFrom} – {c.validTo}{status !== "Expired" && <span className="block text-xs text-ink/55">{left} days left</span>}</td>
                  <td className="px-4 py-3.5"><StatusBadge tone={status === "Active" ? "success" : status === "Renewal due" ? "pending" : "neutral"}>{status}</StatusBadge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex items-center gap-2 border-t border-gray-100 px-5 py-3 text-xs text-ink/55">
          <IconEyeOff className="size-4 shrink-0" /> Freight terms only. The commercial value of the minerals you carry is not shared with transport.
        </p>
      </Panel>
    </>
  );
}
