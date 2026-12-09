"use client";

import Link from "next/link";
import { useState } from "react";
import { IconClipboardCheck, IconClock, IconPlus, IconSearch } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatCard, StatusBadge, type BadgeTone } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { HrGate } from "@/components/chain/HrShell";
import { ChainGate } from "@/components/chain/ChainUI";
import { AuditDesk } from "@/components/chain/AuditDesk";
import { INSPECTION_LOTS_QUERY, type InspLot } from "@/lib/chain/finance";
import { fmtTime, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { RequestInspectionModal, inspectable } from "./RequestInspectionModal";

const tone: Record<string, BadgeTone> = { ASSIGNED: "pending", COMPLETED: "success", DECLINED: "danger", EXPIRED: "neutral" };

/** Independent lot inspections on-chain (InspectionRegistry): request one, follow the drawn inspector to the result. */
export default function InspectionsPage() {
  return (
    <>
      <PageHeader title="Inspections" subtitle="Independent inspections of your lots. Each request draws an inspector at random from your licensing authority's roster; the result is anchored on the lot's passport." />
      <HrGate what="request inspections">{(hr) => <Inspections org={hr.org!} />}</HrGate>
      <h2 className="mt-8 text-xl font-semibold">Third-party audits</h2>
      <p className="mb-4 mt-1 text-sm text-ink/65">Company-level audits by an accredited firm (ICGLR, OECD, RMI). A passed, reviewed audit certifies your company for the scheme on-chain.</p>
      <ChainGate what="manage audits"><AuditDesk /></ChainGate>
    </>
  );
}

function Inspections({ org }: { org: string }) {
  const [tab, setTab] = useState("All");
  const [adding, setAdding] = useState(false);
  const { data } = useSubgraph<{ lots: InspLot[] }>(["inspection-lots", org], INSPECTION_LOTS_QUERY, { org }, { refetchMs: 20_000 });
  const lots = data?.lots ?? [];
  const all = lots.flatMap((l) => l.inspections.map((i) => ({ ...i, lot: l })));
  const rows = all.filter((i) => tab === "All" || i.status === tab.toUpperCase());

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!lots.some(inspectable)}>Request inspection</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconClock} tone="orange" label="Under way" value={all.filter((i) => i.status === "ASSIGNED").length} delta="" note="inspections" />
        <StatCard deltaDir="none" icon={IconClipboardCheck} tone="green" label="Completed" value={all.filter((i) => i.status === "COMPLETED").length} delta="" note="inspections" />
        <StatCard deltaDir="none" icon={IconSearch} tone="violet" label="Ready to inspect" value={lots.filter(inspectable).length} delta="" note="lots cleared at site" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={["All", "Assigned", "Completed", "Declined", "Expired"].map((k) => ({ key: k, label: k === "Assigned" ? "Under way" : k, count: k === "All" ? all.length : all.filter((i) => i.status === k.toUpperCase()).length }))} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {!data ? <p className="px-3 text-sm text-ink/60">Reading inspections…</p> : rows.length === 0 ? <Empty>No inspections {tab === "All" ? "yet" : `${tab.toLowerCase()}`}.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Inspection", "Lot", "Site", "Inspector", "Due", "Status"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/miner/inspections/${i.id}`} className="hover:underline">#{i.id}</Link><span className="block text-xs font-normal text-ink/60">round {i.round} · {fmtTime(i.assignedAt)}</span></td>
                    <td className="px-3"><Link href={`/explorer/lot/${i.lot.id}`} className="underline">Lot #{i.lot.id}</Link> {humanize(i.lot.mineralName)}</td>
                    <td className="px-3">{i.lot.site ? <Link href={`/miner/mining-sites/${i.lot.site.id}`} className="hover:underline">#{i.lot.site.id}</Link> : "—"}</td>
                    <td className="px-3 font-mono text-xs">{shortHex(i.inspector.id)}</td>
                    <td className="px-3">{fmtTime(i.dueBy)}</td>
                    <td className="px-3"><StatusBadge tone={tone[i.status] ?? "neutral"}>{i.status === "ASSIGNED" ? "Under way" : humanize(i.status)}</StatusBadge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {adding && <RequestInspectionModal onClose={() => setAdding(false)} />}
    </>
  );
}
