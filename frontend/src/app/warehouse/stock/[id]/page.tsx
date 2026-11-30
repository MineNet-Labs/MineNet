"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconArrowsMove, IconHistory, IconReceipt, IconRoute } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, PrimaryButton } from "@/components/ui";
import { BackLink, CRUMB, Fact, StatusBadge, caseTone, lotTone, permHint, receiptTone, useCan } from "@/components/warehouse/common";
import { MoveModal, RaiseCaseModal } from "@/components/warehouse/forms";
import { useStore } from "@/lib/store";
import { daysSince, depositorName, kgFmt, lotValueUsd, usd } from "@/lib/warehouse";

export default function LotDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const canMove = useCan("move");
  const [modal, setModal] = useState<null | "move" | "hold">(null);
  const l = s.whLots.find((x) => x.id === decodeURIComponent(id));
  if (!l) return <><BackLink href="/warehouse/stock" label="Stock" /><Card><Empty>Lot {id} isn&apos;t in this warehouse.</Empty></Card></>;
  const receipt = s.whReceipts.find((w) => w.lotId === l.id);
  const cases = s.whCases.filter((c) => c.lotId === l.id);
  const releases = s.whReleases.filter((r) => r.lotId === l.id);
  const live = l.status !== "Released";

  return (
    <>
      <BackLink href="/warehouse/stock" label="Stock" />
      <PageHeader crumb={CRUMB} title={l.id} subtitle={`${l.mineral} · ${l.grade} · owned by ${depositorName(s, l.depositorId)}`}
        actions={live ? (
          <>
            <button onClick={() => setModal("hold")} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] text-danger hover:bg-page"><IconAlertTriangle className="size-5" /> Put on hold</button>
            <PrimaryButton icon={IconArrowsMove} disabled={!canMove} title={!canMove ? permHint("move") : undefined} onClick={() => setModal("move")}>Move bay</PrimaryButton>
          </>
        ) : undefined} />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><CardTitle>Lot</CardTitle><StatusBadge tone={lotTone[l.status]}>{l.status}</StatusBadge></div>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
            <Fact label="Quantity">{kgFmt(l.kg)}</Fact>
            <Fact label="Value (reference)">{usd(lotValueUsd(l))}</Fact>
            <Fact label="Bay">{live ? l.bay : "—"}</Fact>
            <Fact label="Seal">{l.seal}</Fact>
            <Fact label="Received">{l.received}</Fact>
            <Fact label={live ? "Days in store" : "Released"}>{live ? `${daysSince(l.received)} days` : l.released}</Fact>
          </div>
          <Link href={`/supply/traceability?lot=${l.id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#1F5B3A]"><IconRoute className="size-4" /> Full passport, mine to buyer</Link>
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconReceipt}>Warehouse receipt</CardTitle>
          {receipt ? (
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between"><b className="font-medium">{receipt.id}</b><StatusBadge tone={receiptTone[receipt.status]}>{receipt.status}</StatusBadge></div>
              <p className="text-ink/70">{kgFmt(receipt.kg)} · issued {receipt.issued}{receipt.lender ? ` · pledged to ${receipt.lender}` : ""}</p>
              <p className="font-mono text-xs text-ink/55">tx {receipt.tx}</p>
              <Link href="/warehouse/receipts" className="inline-block font-medium text-[#1F5B3A]">All receipts →</Link>
            </div>
          ) : <p className="mt-4 text-sm text-ink/60">No receipt.</p>}
        </Card>
        <Card className="p-5 lg:col-span-2">
          <CardTitle icon={IconHistory}>History</CardTitle>
          <ol className="mt-4 space-y-3 border-l-2 border-gray-100 pl-4 text-sm">
            {[...l.history].reverse().map((h, i) => (
              <li key={i} className="relative"><i className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-[#1F5B3A]" /><p>{h.text}</p><p className="text-xs text-ink/60">{h.date} · {h.by}</p></li>
            ))}
          </ol>
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconAlertTriangle}>Cases and releases</CardTitle>
          <ul className="mt-4 space-y-2 text-sm">
            {cases.map((c) => <li key={c.id}><Link href="/warehouse/discrepancies" className="flex justify-between gap-2 hover:text-[#1F5B3A]"><span>{c.id} · {c.kind}</span><StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge></Link></li>)}
            {releases.map((r) => <li key={r.id}><Link href={`/warehouse/releases/${r.id}`} className="flex justify-between gap-2 hover:text-[#1F5B3A]"><span>{r.id} · to {r.destination}</span><span className="text-ink/60">{r.status}</span></Link></li>)}
            {!cases.length && !releases.length && <li className="text-ink/60">None.</li>}
          </ul>
        </Card>
      </div>
      {modal === "move" && <MoveModal lot={l} onClose={() => setModal(null)} />}
      {modal === "hold" && <RaiseCaseModal lot={l} onClose={() => setModal(null)} />}
    </>
  );
}
