"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { IconDownload, IconListCheck, IconTruckLoading } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, PrimaryButton, toast } from "@/components/ui";
import { BackLink, CRUMB, Check, Fact, StatusBadge, permHint, releaseTone, useCan } from "@/components/warehouse/common";
import { HandoverModal, RejectReleaseModal } from "@/components/warehouse/forms";
import { downloadFile } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { WH_NAME, attempt, depositorName, kgFmt, releaseChecks, setFeeOverride } from "@/lib/warehouse";

export default function ReleaseDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const canRelease = useCan("release");
  const canFees = useCan("fees");
  const [modal, setModal] = useState<null | "handover" | "reject">(null);
  const r = s.whReleases.find((x) => x.id === id);
  if (!r) return <><BackLink href="/warehouse/releases" label="Releases" /><Card><Empty>Release {id} not found.</Empty></Card></>;
  const lot = s.whLots.find((l) => l.id === r.lotId);
  const checks = releaseChecks(s, r);
  const ok = checks.every((c) => c.ok);
  const feeCheck = checks.find((c) => c.key === "fees")!;
  const note = () =>
    downloadFile(`dispatch-note-${r.id}.txt`, [
      `DISPATCH NOTE ${r.id}`, "", `Warehouse: ${WH_NAME}`, `Lot: ${r.lotId} (${lot?.mineral ?? ""} ${lot?.grade ?? ""})`, `Owner: ${depositorName(s, r.requestedBy)}`,
      `Weight released: ${r.handover ? kgFmt(r.handover.kg) : ""}`, `New seal: ${r.handover?.newSeal ?? ""}`, `Transporter: ${r.transporter}`, `Destination: ${r.destination}`,
      `Released: ${r.handover?.date ?? ""} by ${r.handover?.by ?? ""}`, "Signed by the warehouse and the transporter with their wallets.",
    ].join("\n"));

  return (
    <>
      <BackLink href="/warehouse/releases" label="Releases" />
      <PageHeader crumb={CRUMB} title={`Release ${r.id}`} subtitle={`${r.lotId} to ${r.destination}, requested by ${depositorName(s, r.requestedBy)} on ${r.requested}`}
        actions={r.status === "Requested" ? (
          <>
            <button disabled={!canRelease} onClick={() => setModal("reject")} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] text-danger hover:bg-page disabled:opacity-50">Reject</button>
            <PrimaryButton icon={IconTruckLoading} disabled={!ok || !canRelease} title={!canRelease ? permHint("release") : !ok ? "Fix the failed checks first" : undefined} onClick={() => setModal("handover")}>Hand over</PrimaryButton>
          </>
        ) : r.status === "Released" ? <PrimaryButton icon={IconDownload} onClick={note}>Dispatch note (PDF)</PrimaryButton> : <StatusBadge tone={releaseTone[r.status]}>{r.status}</StatusBadge>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconListCheck}>Release checks</CardTitle>
          {r.status === "Requested" ? (
            <>
              <ul className="mt-4 space-y-3 text-sm">
                {checks.map((c) => <Check key={c.key} ok={c.ok}>{c.label}{!c.ok && <span className="block text-xs text-danger">{c.why}</span>}</Check>)}
              </ul>
              {!feeCheck.ok || r.feeOverride ? (
                <button disabled={!canFees} title={!canFees ? permHint("fees") : undefined} onClick={() => { const e = attempt(() => setFeeOverride(r.id, !r.feeOverride)); if (e) toast(e, "error"); }}
                  className="mt-4 rounded-full border border-gray-200 px-4 py-2 text-sm hover:border-[#1F5B3A] disabled:opacity-50">
                  {r.feeOverride ? "Restore the fee block" : "Manager: release despite unpaid fees"}
                </button>
              ) : null}
              <p className="mt-4 text-xs text-ink/55">{ok ? "Everything passes. Pick the lot, re-weigh, fit a new seal and hand over." : "The lot can't leave until every check passes."}</p>
            </>
          ) : r.status === "Rejected" ? <p className="mt-4 text-sm text-ink/70">Rejected: {r.note}</p> : (
            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <Fact label="Weight released">{kgFmt(r.handover!.kg)}</Fact>
              <Fact label="New seal">{r.handover!.newSeal}</Fact>
              <Fact label="Released">{r.handover!.date}</Fact>
              <Fact label="By">{r.handover!.by}</Fact>
            </div>
          )}
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconTruckLoading}>Lot and transport</CardTitle>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <Fact label="Lot">{r.lotId}</Fact>
            <Fact label="Mineral">{lot ? `${lot.mineral} · ${lot.grade}` : "—"}</Fact>
            <Fact label="In stock">{lot ? kgFmt(lot.kg) : "—"}</Fact>
            <Fact label="Bay">{lot && lot.status !== "Released" ? lot.bay : "—"}</Fact>
            <Fact label="Transporter">{r.transporter}</Fact>
            <Fact label="Destination">{r.destination}</Fact>
          </div>
        </Card>
      </div>
      {modal === "handover" && lot && <HandoverModal r={r} lot={lot} onClose={() => setModal(null)} />}
      {modal === "reject" && <RejectReleaseModal r={r} onClose={() => setModal(null)} />}
    </>
  );
}
