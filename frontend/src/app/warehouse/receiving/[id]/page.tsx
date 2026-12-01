"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconCamera, IconCircleCheck, IconTruckDelivery } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, PrimaryButton } from "@/components/ui";
import { BackLink, CRUMB, Check, Fact, StatusBadge, inboundTone, permHint, useCan } from "@/components/warehouse/common";
import { ReceiveModal } from "@/components/warehouse/forms";
import { useStore } from "@/lib/store";
import { TOLERANCE_PCT, daysUntil, depositorName, kgFmt, receivingBlocked } from "@/lib/warehouse";

export default function InboundDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const allowed = useCan("receive");
  const [open, setOpen] = useState(false);
  const i = s.whInbound.find((x) => x.id === id);
  if (!i) return <><BackLink href="/warehouse/receiving" label="Receiving" /><Card><Empty>Arrival {id} not found.</Empty></Card></>;
  const r = i.receipt;
  return (
    <>
      <BackLink href="/warehouse/receiving" label="Receiving" />
      <PageHeader crumb={CRUMB} title={`${i.lotId} arrival`} subtitle={`${i.id} · ${i.mineral} ${i.grade} from ${depositorName(s, i.depositorId)}`}
        actions={i.status === "Expected" ? <PrimaryButton icon={IconTruckDelivery} disabled={!allowed || !!receivingBlocked(s)} title={!allowed ? permHint("receive") : undefined} onClick={() => setOpen(true)}>Receive lot</PrimaryButton> : <StatusBadge tone={inboundTone[i.status]}>{i.status}</StatusBadge>} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconTruckDelivery}>Dispatch record</CardTitle>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <Fact label="Transporter">{i.transporter}</Fact>
            <Fact label="Driver · vehicle">{i.driver} · {i.vehicle}</Fact>
            <Fact label="Route">{i.route}{i.offRoute && i.status === "Expected" && <span className="block text-xs text-danger">Left the planned route</span>}</Fact>
            <Fact label="Seal">{i.seal}</Fact>
            <Fact label="Dispatched">{kgFmt(i.dispatchedKg)} on {i.dispatched}</Fact>
            <Fact label="ETA"><span className={i.status === "Expected" && daysUntil(i.eta) < 0 ? "text-danger" : ""}>{i.eta}</span></Fact>
          </div>
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconCircleCheck}>Gate checks</CardTitle>
          {!r ? <p className="mt-4 text-sm text-ink/60">Not received yet. At the gate: check the seal, weigh gross and tare, pick the bay, take photos and get the driver&apos;s signature.</p> : (
            <>
              <ul className="mt-4 space-y-2 text-sm">
                <Check ok={r.sealOk}>Seal {r.sealSeen || "missing"} {r.sealOk ? "matches and is intact" : `doesn't match ${i.seal} or was tampered with`}</Check>
                <Check ok={Math.abs(r.diffPct) <= TOLERANCE_PCT}>Net {kgFmt(r.net)} (gross {kgFmt(r.gross)} − tare {kgFmt(r.tare)}), {r.diffPct > 0 ? "+" : ""}{r.diffPct}% vs dispatch (allowed ±{TOLERANCE_PCT}%)</Check>
                <Check ok={r.driverSigned}>Driver signed the handover</Check>
              </ul>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <Fact label="Stored in"><Link href="/warehouse/bays" className="hover:text-[#1F5B3A]">{r.bay}</Link></Fact>
                <Fact label="Received">{r.date} by {r.by}</Fact>
              </div>
              <p className="mt-4 flex flex-wrap gap-2 text-xs">{r.photos.map((p) => <span key={p} className="inline-flex items-center gap-1 rounded-full bg-page px-3 py-1"><IconCamera className="size-3.5" />{p}</span>)}</p>
              <Link href={`/warehouse/stock/${i.lotId}`} className="mt-4 inline-block text-sm font-medium text-[#1F5B3A]">Open the lot →</Link>
            </>
          )}
        </Card>
      </div>
      {open && <ReceiveModal inb={i} onClose={() => setOpen(false)} />}
    </>
  );
}
