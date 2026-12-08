"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { SiteReportModal } from "@/components/chain/SiteReportForm";
import { TUNNELS_QUERY, tunnelTone, type HrTunnel, type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

/** One shaft (tunnel) on-chain: status, the report that last changed it, and status changes. */
export function ShaftDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Link href="/miner/mine-shafts" className="mb-4 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Mine shafts</Link>
      <HrGate what="see this shaft">{(hr) => <Detail hr={hr} tunnelKey={decodeURIComponent(id)} />}</HrGate>
    </>
  );
}

function Detail({ hr, tunnelKey }: { hr: ReturnType<typeof useCompanyHr>; tunnelKey: string }) {
  const { data, refetch } = useSubgraph<{ tunnels: HrTunnel[] }>(["tunnels", hr.org], TUNNELS_QUERY, { org: hr.org ?? "" }, { enabled: Boolean(hr.org) });
  const [status, setStatus] = useState<string | null>(null);
  const t = data?.tunnels.find((x) => x.id === tunnelKey);
  if (!data) return <p className="text-sm text-ink/60">Reading the shaft…</p>;
  if (!t) return <Empty>This shaft is not on-chain for your company.</Empty>;
  const report = hr.reports.find((r) => r.id === t.lastReport.id);
  return (
    <>
      <PageHeader title={t.tunnelName} subtitle={`Site #${t.site.id} · ${t.site.district} · updated ${fmtTime(t.updatedAt)}`} />
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <span className="flex items-center gap-3 text-sm">Status <StatusBadge tone={tunnelTone[t.status] ?? "neutral"}>{humanize(t.status)}</StatusBadge></span>
        {t.status !== "CLOSED" && (
          <span className="flex gap-2">
            <button onClick={() => setStatus(t.status === "ACTIVE" ? "2" : "1")} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-xs font-semibold text-white">{t.status === "ACTIVE" ? "Pause shaft" : "Reopen shaft"}</button>
            <button onClick={() => setStatus("3")} className="rounded-full border border-gray-200 px-4 py-2 text-xs font-medium">Close shaft</button>
          </span>
        )}
      </Card>
      <Card className="p-5 text-sm">
        <p className="font-medium">Last changed by report #{t.lastReport.id}</p>
        {report ? <p className="mt-1 text-ink/60">{humanize(report.kind)} report · {humanize(report.status)} · covers {fmtTime(report.periodStart)} → {fmtTime(report.periodEnd)}</p> : null}
        {report && <div className="mt-3"><EvidenceFiles anchor={report.reportHash} /></div>}
      </Card>
      {status && <SiteReportModal sites={hr.sites} tunnels={data.tunnels} initial={{ kind: 0, siteId: t.site.id, change: { name: t.tunnelName, status } }} onClose={() => setStatus(null)} onDone={() => void refetch()} />}
    </>
  );
}
