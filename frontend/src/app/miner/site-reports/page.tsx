"use client";

import { useState } from "react";
import { IconClipboardCheck, IconClipboardList, IconClipboardX, IconPlus } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatCard, StatusBadge, type BadgeTone } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { SiteReportModal } from "@/components/chain/SiteReportForm";
import { TUNNELS_QUERY, type HrTunnel, type useCompanyHr } from "@/lib/chain/hr";
import { fmtGrams, fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

const tone: Record<string, BadgeTone> = { SUBMITTED: "pending", ACCEPTED: "success", REJECTED: "danger" };

/** Shift and period reports on-chain (SiteOperations): filed by site staff, checked by the site inspector. */
export default function SiteReportsPage() {
  return (
    <>
      <PageHeader title="Site reports" subtitle="Shift logs and period reports filed on-chain. The site inspector accepts or rejects each one and verifies the declared output." />
      <HrGate what="file site reports">{(hr) => <Reports hr={hr} />}</HrGate>
    </>
  );
}

function Reports({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const [tab, setTab] = useState("All");
  const [adding, setAdding] = useState(false);
  const { data } = useSubgraph<{ tunnels: HrTunnel[] }>(["tunnels", hr.org], TUNNELS_QUERY, { org: hr.org ?? "" }, { enabled: Boolean(hr.org) });
  const all = hr.reports;
  const rows = all.filter((r) => tab === "All" || r.status === tab.toUpperCase());

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!hr.sites.length}>File report</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconClipboardList} tone="orange" label="Waiting for inspector" value={all.filter((r) => r.status === "SUBMITTED").length} delta="" note="reports" />
        <StatCard deltaDir="none" icon={IconClipboardCheck} tone="green" label="Accepted" value={all.filter((r) => r.status === "ACCEPTED").length} delta="" note="reports" />
        <StatCard deltaDir="none" icon={IconClipboardX} tone="gray" label="Rejected" value={all.filter((r) => r.status === "REJECTED").length} delta="" note="reports" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={["All", "Submitted", "Accepted", "Rejected"].map((k) => ({ key: k, label: k === "Submitted" ? "Waiting" : k, count: k === "All" ? all.length : all.filter((r) => r.status === k.toUpperCase()).length }))} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {rows.length === 0 ? <Empty>{hr.sites.length ? "No reports on-chain yet." : "Register a mine site first."}</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Report", "Site", "Covers", "Output (declared → verified)", "Status", "Files"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">#{r.id}<span className="block text-xs font-normal text-ink/60">{humanize(r.kind)} · {fmtTime(r.submittedAt)}</span></td>
                    <td className="px-3">#{r.site.id}</td>
                    <td className="px-3">{fmtTime(r.periodStart)} → {fmtTime(r.periodEnd)}</td>
                    <td className="px-3">{r.outputs.length ? r.outputs.map((o) => <span key={o.mineralName} className="block">{humanize(o.mineralName)}: {fmtGrams(o.estimated)}{r.status === "ACCEPTED" ? ` → ${fmtGrams(o.verified)}` : ""}</span>) : "—"}</td>
                    <td className="px-3"><StatusBadge tone={tone[r.status] ?? "neutral"}>{r.status === "SUBMITTED" ? "Waiting" : humanize(r.status)}</StatusBadge></td>
                    <td className="px-3"><EvidenceFiles anchor={r.reportHash} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {adding && <SiteReportModal sites={hr.sites} tunnels={data?.tunnels ?? []} onClose={() => setAdding(false)} onDone={() => setTab("Submitted")} />}
    </>
  );
}
