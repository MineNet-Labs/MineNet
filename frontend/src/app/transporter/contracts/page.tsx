"use client";

import { useState } from "react";
import { IconClock, IconEyeOff, IconFileText, IconPencil, IconPlus, IconRoute, IconShieldCheck, IconTrash } from "@tabler/icons-react";
import { PageHeader, PrimaryButton, StatusBadge, toast } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { HaulModal } from "@/components/ProposalForms";
import { deleteHaulDraft } from "@/lib/proposals";
import type { HaulContract } from "@/lib/transportData";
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
  // Agreement being proposed (true = new) or a draft being edited.
  const [editing, setEditing] = useState<HaulContract | true | null>(null);
  if (!dispatcher) return <DispatcherOnly area="Contracts & Rates" />;

  const rows = state.haulContracts.map((c) => {
    const left = daysUntil(c.validTo, nowMs);
    const status = c.status === "Draft" ? "Draft" : c.status === "Proposed" ? "Awaiting client" : left < 0 ? "Expired" : left <= 45 ? "Renewal due" : "Active";
    return { c, left, status };
  });
  const active = rows.filter((r) => r.status === "Active" || r.status === "Renewal due");
  const proposals = rows.filter((r) => r.status === "Draft" || r.status === "Awaiting client").length;

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Contracts & Rates"
        subtitle="Your hauling agreements with mining companies: freight rates, delivery windows, cargo cover and authorised routes."
        actions={<PrimaryButton icon={IconPlus} onClick={() => setEditing(true)}>Propose agreement</PrimaryButton>}
      />

      <KpiRow>
        <KpiTile icon={IconFileText} label="Active agreements" value={active.length} hint={`${proposals} draft or awaiting client · ${rows.filter((r) => r.status === "Expired").length} expired`} />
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
                  <td className="px-4 py-3.5">
                    <StatusBadge tone={status === "Active" ? "success" : status === "Renewal due" || status === "Awaiting client" ? "pending" : "neutral"}>{status}</StatusBadge>
                    {c.status === "Draft" && (
                      <span className="mt-2 flex gap-2">
                        <button onClick={() => setEditing(c)} className="inline-flex items-center gap-1 rounded-full border border-[#1F5B3A]/40 px-3 py-1.5 text-xs font-medium text-[#1F5B3A] hover:bg-primary-soft">
                          <IconPencil className="size-3.5" /> Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (await confirmAction({ title: `Delete draft ${c.id}?`, message: `The draft for ${c.client} is removed. Nothing was sent.`, confirmLabel: "Delete draft", tone: "danger" })) {
                              deleteHaulDraft(c.id);
                              toast(`Draft ${c.id} deleted`);
                            }
                          }}
                          aria-label={`Delete draft ${c.id}`}
                          className="grid size-7 place-items-center rounded-full border border-gray-200 text-ink/60 hover:text-danger"
                        >
                          <IconTrash className="size-3.5" />
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex items-center gap-2 border-t border-gray-100 px-5 py-3 text-xs text-ink/55">
          <IconEyeOff className="size-4 shrink-0" /> Freight terms only. The commercial value of the minerals you carry is not shared with transport.
        </p>
      </Panel>
      {editing && <HaulModal draft={editing === true ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
