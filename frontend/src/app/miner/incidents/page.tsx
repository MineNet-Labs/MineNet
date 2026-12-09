"use client";

import { useState } from "react";
import { IconAlertTriangle, IconPlus } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatusBadge } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { SiteReportModal } from "@/components/chain/SiteReportForm";
import { type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

type Filed = { id: string; reportId: string; siteId: string; kind: number; periodStart: string; periodEnd: string; reportHash: string; blockTimestamp: string };

/**
 * Safety incidents, recorded on-chain inside site reports (SiteOperations):
 * a shift report carries the incident count, with the account and photos on IPFS.
 */
export default function IncidentsPage() {
  return (
    <>
      <PageHeader title="Incidents" subtitle="Accidents and near misses are filed on-chain in a shift report: the count on-chain, the account and photos on IPFS. The site inspector checks every report." />
      <HrGate what="report incidents">{(hr) => <Incidents hr={hr} />}</HrGate>
    </>
  );
}

function Incidents({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const [adding, setAdding] = useState(false);
  const siteIds = hr.sites.map((s) => s.id);
  const { data, refetch } = useSubgraph<{ reportSubmitteds: Filed[] }>(
    ["incident-reports", siteIds.join(",")],
    `query($sites: [BigInt!]!) { reportSubmitteds(first: 300, where: { siteId_in: $sites }, orderBy: blockTimestamp, orderDirection: desc) { id reportId siteId kind periodStart periodEnd reportHash blockTimestamp } }`,
    { sites: siteIds },
    { enabled: siteIds.length > 0, refetchMs: 20_000 },
  );
  const statusOf = (id: string) => hr.reports.find((r) => r.id === id)?.status ?? "SUBMITTED";

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!hr.sites.length}>Report an incident</PrimaryButton></div>
      <Card className="p-5">
        <p className="flex items-start gap-2 text-sm text-ink/70"><IconAlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" /> File a shift report covering the shift when it happened, set <b className="mx-1 font-medium">Safety incidents</b> and describe it in the notes with photos. Serious incidents must also be reported to RMB directly.</p>
      </Card>
      <Card className="overflow-x-auto px-2 py-4">
        {!hr.sites.length ? <Empty>Register a mine site first.</Empty> : !data ? <p className="px-3 text-sm text-ink/60">Reading reports…</p> : data.reportSubmitteds.length === 0 ? <Empty>No reports filed yet.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Report", "Site", "Covers", "Status", "Account & photos"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.reportSubmitteds.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-medium">#{r.reportId}<span className="block text-xs font-normal text-ink/60">{r.kind === 1 ? "Shift" : "Period"} · {fmtTime(r.blockTimestamp)}</span></td>
                  <td className="px-3">#{r.siteId}</td>
                  <td className="px-3">{fmtTime(r.periodStart)} → {fmtTime(r.periodEnd)}</td>
                  <td className="px-3"><StatusBadge tone={statusOf(r.reportId) === "ACCEPTED" ? "success" : statusOf(r.reportId) === "REJECTED" ? "danger" : "pending"}>{statusOf(r.reportId) === "SUBMITTED" ? "Waiting" : humanize(statusOf(r.reportId))}</StatusBadge></td>
                  <td className="px-3"><EvidenceFiles anchor={r.reportHash} compact /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {adding && <SiteReportModal sites={hr.sites} initial={{ kind: 1 }} onClose={() => setAdding(false)} onDone={() => void refetch()} />}
    </>
  );
}
