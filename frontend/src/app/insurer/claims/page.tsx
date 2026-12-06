"use client";

import Link from "next/link";
import { GROUP_INSURER } from "@/lib/coverData";
import { useState } from "react";
import { IconAlertTriangle, IconFirstAidKit, IconShieldCheck, IconTruck } from "@tabler/icons-react";
import { Card, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CaseCard, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { claimTone, useInsurer } from "@/components/insurer/common";
import { fmtNum } from "@/lib/data";
import { siteName } from "@/lib/store";
import { claimableIncidents, decideIncidentClaim, dutyEvidence, openIncidentClaim, type IncidentClaim } from "@/lib/cover";

export default function InsurerClaimsPage() {
  const { state, me, claims } = useInsurer();
  const [tab, setTab] = useState("All");
  const [deciding, setDeciding] = useState<{ c: IncidentClaim; approve: boolean } | null>(null);
  const rows = claims.filter((c) => tab === "All" || c.status === tab);
  const group = me.id === GROUP_INSURER;
  const incidentClaims = state.incidentClaims.filter((c) => c.insurerId === me.id);
  const opened = new Set(incidentClaims.map((c) => c.incidentId));
  const incidents = group ? claimableIncidents(state) : [];
  const toAssess = incidents.filter((i) => !opened.has(i.id));
  const incidentOf = (id: string) => incidents.find((i) => i.id === id);

  return (
    <>
      <PageHeader title="Claims" subtitle="Incidents logged on MineNet that may lead to a claim, incident claims under review, and lot claims filed by your clients." />

      {group && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Panel icon={IconAlertTriangle} title="Incidents to assess" count={toAssess.length} urgent={toAssess.length > 0}>
            {toAssess.length === 0 ? (
              <PanelEmpty>No new safety or transit incidents.</PanelEmpty>
            ) : (
              <div className="space-y-3 p-5">
                {toAssess.map((i) => {
                  const site = i.source === "Safety" ? dutyEvidence(state, i.where, i.date) : null;
                  return (
                    <CaseCard
                      key={i.key}
                      attention="waiting"
                      title={i.title}
                      id={i.id}
                      badge={<StatusBadge tone="neutral" icon={i.source === "Safety" ? IconFirstAidKit : IconTruck}>{i.source}</StatusBadge>}
                      meta={`${i.source === "Safety" ? siteName(state, i.where) : `Trip ${i.where}`} · ${i.date}${i.injured ? ` · ${i.injured} injured` : ""}`}
                      footer={
                        <button onClick={() => (openIncidentClaim(i.source, i.id), toast(`Claim opened for ${i.id}`))} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">
                          Open claim investigation
                        </button>
                      }
                    >
                      <p className="text-ink/75">{i.detail}</p>
                      {site && (
                        <p className="mt-2 flex items-start gap-2 rounded-xl bg-page px-3 py-2 text-xs text-ink/70">
                          <IconShieldCheck className="mt-0.5 size-4 shrink-0 text-[#1F5B3A]" />
                          <span>
                            QR attendance that day: {site.present} of {site.onRoster} workers checked in · HSE log anchored <span className="font-mono">{site.hseHash.slice(0, 10)}…</span>
                          </span>
                        </p>
                      )}
                    </CaseCard>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel icon={IconShieldCheck} title="Incident claims" count={incidentClaims.filter((c) => c.status === "Under review").length}>
            {incidentClaims.length === 0 ? (
              <PanelEmpty>No incident claims opened yet.</PanelEmpty>
            ) : (
              <div className="space-y-3 p-5">
                {incidentClaims.map((c) => {
                  const i = incidentOf(c.incidentId);
                  return (
                    <CaseCard
                      key={c.id}
                      attention={c.status === "Under review" ? "waiting" : undefined}
                      title={i?.title ?? c.incidentId}
                      id={c.id}
                      badge={<StatusBadge tone={c.status === "Approved" ? "success" : c.status === "Rejected" ? "danger" : "pending"}>{c.status}</StatusBadge>}
                      meta={`${c.source} incident ${c.incidentId} · opened ${c.opened}${c.amount ? ` · ${c.currency} ${fmtNum(c.amount)}` : ""}`}
                      footer={
                        c.status === "Under review" && (
                          <>
                            <button onClick={() => setDeciding({ c, approve: true })} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">Approve payout</button>
                            <button onClick={() => setDeciding({ c, approve: false })} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">Reject</button>
                          </>
                        )
                      }
                    >
                      {c.note && <p className="text-ink/75">“{c.note}”</p>}
                    </CaseCard>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      )}

      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={["All", "Filed", "Approved", "Rejected"].map((k) => ({ key: k, label: k === "Filed" ? "Lot claims to decide" : k, count: k === "All" ? claims.length : claims.filter((c) => c.status === k).length }))} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {rows.length === 0 ? (
            <Empty>No lot claims here.</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Claim", "Policy", "Lot", "What happened", "Amount", "Filed", "Status"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/insurer/claims/${c.id}`} className="hover:text-[#1F5B3A] hover:underline">{c.id}</Link></td>
                    <td className="px-3"><Link href={`/insurer/policies/${c.policyId}`} className="hover:underline">{c.policyId}</Link></td>
                    <td className="px-3">{c.lotId}</td>
                    <td className="max-w-[320px] truncate px-3" title={c.reason}>{c.reason}</td>
                    <td className="px-3">{c.currency} {fmtNum(c.amount)}</td>
                    <td className="px-3">{c.filed}</td>
                    <td className="px-3"><StatusBadge tone={claimTone[c.status]}>{c.status}</StatusBadge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      <p className="flex items-center gap-2 pl-2 text-xs text-ink/55"><IconAlertTriangle className="size-4" /> Open a lot claim to review the lot&apos;s history and decide it.</p>

      {deciding && (
        <Modal title={`${deciding.approve ? "Approve" : "Reject"} ${deciding.c.id}`} subtitle={deciding.approve ? "The payout is recorded and the client is notified." : "The client is told why."} onClose={() => setDeciding(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              decideIncidentClaim(deciding.c.id, deciding.approve, v.note, deciding.approve ? Number(v.amount) : undefined);
              toast(`${deciding.c.id} ${deciding.approve ? "approved" : "rejected"}`);
              setDeciding(null);
            }}
          >
            {deciding.approve && (
              <Field label={`Payout (${deciding.c.currency})`}>
                <input name="amount" type="number" min={1} required className={inputClass} />
              </Field>
            )}
            <Field label="Note">
              <textarea name="note" required rows={3} className={`${inputClass} h-auto py-3`} placeholder={deciding.approve ? "e.g. Worker on duty per QR attendance; medical costs and 14 days' wages covered" : "e.g. Not on duty that day per QR attendance"} />
            </Field>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setDeciding(null)} className="rounded-full border border-gray-200 bg-white px-6 py-3 text-[15px] font-medium hover:bg-page">Cancel</button>
              <button type="submit" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${deciding.approve ? "bg-[#1F5B3A] hover:bg-primary" : "bg-danger hover:bg-red-700"}`}>{deciding.approve ? "Approve payout" : "Reject claim"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
