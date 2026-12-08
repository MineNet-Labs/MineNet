"use client";

import Link from "next/link";
import { useState } from "react";
import { IconPick, IconPlayerPause, IconPlayerPlay, IconPlus } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatCard, StatusBadge } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { SiteReportModal } from "@/components/chain/SiteReportForm";
import { TUNNELS_QUERY, tunnelTone, type HrTunnel, type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

/** Tunnels (shafts) on-chain: opened, paused and closed through period reports (SiteOperations). */
export default function MineShaftsPage() {
  return (
    <>
      <PageHeader title="Mine shafts" subtitle="Tunnels recorded on-chain. A shaft is opened, paused or closed by filing a period report with the change, which the site inspector then checks." />
      <HrGate what="manage shafts">{(hr) => <Shafts hr={hr} />}</HrGate>
    </>
  );
}

function Shafts({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { data, refetch } = useSubgraph<{ tunnels: HrTunnel[] }>(["tunnels", hr.org], TUNNELS_QUERY, { org: hr.org ?? "" }, { enabled: Boolean(hr.org), refetchMs: 20_000 });
  const tunnels = data?.tunnels ?? [];
  const [change, setChange] = useState<{ siteId?: string; name: string; status: string } | null>(null);

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setChange({ name: "", status: "1" })} disabled={!hr.sites.length}>Open a shaft</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconPlayerPlay} tone="green" label="Active" value={tunnels.filter((t) => t.status === "ACTIVE").length} delta="" note="shafts" />
        <StatCard deltaDir="none" icon={IconPlayerPause} tone="orange" label="Paused" value={tunnels.filter((t) => t.status === "INACTIVE").length} delta="" note="shafts" />
        <StatCard deltaDir="none" icon={IconPick} tone="gray" label="Closed" value={tunnels.filter((t) => t.status === "CLOSED").length} delta="" note="shafts" />
      </div>
      <Card className="overflow-x-auto px-2 py-4">
        {tunnels.length === 0 ? <Empty>{hr.sites.length ? "No shafts on-chain yet. Open one with a period report." : "Register a mine site first."}</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Shaft", "Site", "Status", "Last report", "Updated", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {tunnels.map((t) => (
                <tr key={t.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-medium"><Link href={`/miner/mine-shafts/${encodeURIComponent(t.id)}`} className="hover:underline">{t.tunnelName}</Link></td>
                  <td className="px-3">#{t.site.id} · {t.site.district}</td>
                  <td className="px-3"><StatusBadge tone={tunnelTone[t.status] ?? "neutral"}>{humanize(t.status)}</StatusBadge></td>
                  <td className="px-3">#{t.lastReport.id}</td>
                  <td className="px-3">{fmtTime(t.updatedAt)}</td>
                  <td className="px-3 text-right">
                    {t.status !== "CLOSED" && (
                      <span className="flex justify-end gap-2">
                        <button onClick={() => setChange({ siteId: t.site.id, name: t.tunnelName, status: t.status === "ACTIVE" ? "2" : "1" })} className="text-xs font-medium text-[#1F5B3A] underline">{t.status === "ACTIVE" ? "Pause" : "Reopen"}</button>
                        <button onClick={() => setChange({ siteId: t.site.id, name: t.tunnelName, status: "3" })} className="text-xs text-ink/60 underline">Close</button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {change && <SiteReportModal sites={hr.sites} tunnels={tunnels} initial={{ kind: 0, siteId: change.siteId, change: { name: change.name, status: change.status } }} onClose={() => setChange(null)} onDone={() => void refetch()} />}
    </>
  );
}
