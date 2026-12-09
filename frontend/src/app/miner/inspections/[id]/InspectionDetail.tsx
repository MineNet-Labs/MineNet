"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { INSPECTION_LOTS_QUERY, type InspLot } from "@/lib/chain/finance";
import { fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

/** One inspection on-chain: the lot, the drawn inspector, deadlines and the outcome on the passport. */
export function InspectionDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Link href="/miner/inspections" className="mb-4 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Inspections</Link>
      <HrGate what="see this inspection">{(hr) => <Detail org={hr.org!} inspectionId={decodeURIComponent(id)} />}</HrGate>
    </>
  );
}

function Detail({ org, inspectionId }: { org: string; inspectionId: string }) {
  const { data } = useSubgraph<{ lots: InspLot[] }>(["inspection-lots", org], INSPECTION_LOTS_QUERY, { org }, { refetchMs: 20_000 });
  if (!data) return <p className="text-sm text-ink/60">Reading the inspection…</p>;
  const lot = data.lots.find((l) => l.inspections.some((i) => i.id === inspectionId));
  const ins = lot?.inspections.find((i) => i.id === inspectionId);
  if (!lot || !ins) return <Empty>Inspection #{inspectionId} is not one of your lots&apos; inspections.</Empty>;

  return (
    <>
      <PageHeader title={`Inspection #${ins.id}`} subtitle={`Lot #${lot.id} · ${humanize(lot.mineralName)} · round ${ins.round}`} />
      <Card className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
        <p>Status <StatusBadge tone={ins.status === "COMPLETED" ? "success" : ins.status === "ASSIGNED" ? "pending" : "neutral"}>{ins.status === "ASSIGNED" ? "Under way" : humanize(ins.status)}</StatusBadge></p>
        <p>Inspector <span className="font-mono text-xs">{ins.inspector.id}</span></p>
        <p>Assigned {fmtTime(ins.assignedAt)}</p>
        <p>Due by {fmtTime(ins.dueBy)}</p>
        {ins.closedAt && <p>Closed {fmtTime(ins.closedAt)}</p>}
        <p><Link href={`/explorer/lot/${lot.id}`} className="font-medium text-[#1F5B3A] underline">Open the lot&apos;s passport</Link> for the signed result and certificate.</p>
      </Card>
      {ins.declineReasonHash && (
        <Card className="p-5 text-sm">
          <p className="mb-2 font-medium">Why the inspector declined</p>
          <EvidenceFiles anchor={ins.declineReasonHash} />
        </Card>
      )}
    </>
  );
}
