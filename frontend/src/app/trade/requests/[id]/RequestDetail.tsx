"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Card, Empty, StatusBadge } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { OrgGate } from "@/components/chain/HrShell";
import { ClaimModal, SELLABLE_LOTS_QUERY, useEscrowApproval, type BuyRequestRow, type SellableLot } from "@/components/chain/ListLotModal";
import { useChain } from "@/components/chain/useChain";
import { TradeHeader } from "@/components/trade/common";
import { C } from "@/lib/chain/contracts";
import { fmtBps, fmtGrams, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type Detail = BuyRequestRow & { buyer: { id: string; organization: { id: string } | null }; lot: { id: string } | null; pricePerKg: string | null; total: string | null; refund: string | null; order: { id: string } | null; createdAt: string };

/** A buy request on-chain: the buyer can cancel it, a seller can fill it with a lot. */
export function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-5">
      <Link href="/trade/requests" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Buy requests</Link>
      <OrgGate what="see this request">{(me) => <View id={decodeURIComponent(id)} org={me.orgId} />}</OrgGate>
    </div>
  );
}

function View({ id, org }: { id: string; org: string }) {
  const { send, busy } = useChain();
  const approve = useEscrowApproval();
  const [filling, setFilling] = useState(false);
  const { data, refetch } = useSubgraph<{ buyRequest: Detail | null; lots: SellableLot[] }>(
    ["trade-request", id, org],
    `query($id: ID!, $org: String!) {
      buyRequest(id: $id) { id buyer { id organization { id } } mineralName minQuantity maxQuantity maxPricePerKg minGradeBps expiresAt status lot { id } pricePerKg total refund order { id } createdAt }
      ${SELLABLE_LOTS_QUERY.replace(/^query\(\$org: String!\) \{ /, "").replace(/ \}$/, "")}
    }`,
    { id, org },
    { refetchMs: 20_000 },
  );
  if (!data) return <p className="text-sm text-ink/60">Reading the request…</p>;
  const r = data.buyRequest;
  if (!r) return <Empty>Buy request #{id} is not on-chain.</Empty>;
  const mine = r.buyer.organization?.id === org;
  const lots = data.lots.filter((l) => l.mineralName === r.mineralName && !l.escrowLocked && !l.frozen && BigInt(l.quantity) >= BigInt(r.minQuantity));
  const cancel = async () => {
    if (!(await confirmAction({ title: `Cancel buy request #${r.id}?`, message: "The unused deposit is credited back; withdraw it from Payments.", confirmLabel: "Cancel request", tone: "danger" }))) return;
    await send("Cancel buy request", { ...C.market, functionName: "cancelBuyRequest", args: [BigInt(r.id)] }).then(() => refetch()).catch(() => {});
  };
  return (
    <>
      <TradeHeader title={`Buy request #${r.id}`} subtitle={`${humanize(r.mineralName)} · ${mine ? "yours" : `from ${shortHex(r.buyer.id)}`} · posted ${fmtTime(r.createdAt)}`} actions={<StatusBadge tone={r.status === "OPEN" ? "pending" : r.status === "FILLED" ? "success" : "neutral"}>{humanize(r.status)}</StatusBadge>} />
      <Card className="grid grid-cols-2 gap-4 p-5 text-sm md:grid-cols-4">
        <p><span className="block text-xs text-ink/60">Quantity</span>{fmtGrams(r.minQuantity)} – {fmtGrams(r.maxQuantity)}</p>
        <p><span className="block text-xs text-ink/60">Max price</span>{fmtUsd6(r.maxPricePerKg)} / kg</p>
        <p><span className="block text-xs text-ink/60">Min grade</span>{r.minGradeBps ? fmtBps(r.minGradeBps) : "none"}</p>
        <p><span className="block text-xs text-ink/60">Open until</span>{fmtTime(r.expiresAt)}</p>
        {r.lot && <p><span className="block text-xs text-ink/60">Filled with</span><Link href={`/explorer/lot/${r.lot.id}`} className="underline">lot #{r.lot.id}</Link> at {fmtUsd6(r.pricePerKg)} / kg</p>}
        {r.order && <p><span className="block text-xs text-ink/60">Order</span><Link href={`/trade/orders/${r.order.id}`} className="underline">#{r.order.id}</Link></p>}
      </Card>
      {r.status === "OPEN" && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
          {mine ? <>
            <span>Cancelling credits the unused deposit back to you.</span>
            <button disabled={!!busy} onClick={() => void cancel()} className="rounded-full border border-gray-300 px-5 py-2 font-semibold disabled:opacity-40">Cancel request</button>
          </> : <>
            <span>{lots.length ? `${lots.length} of your lots match.` : "None of your lots matches the mineral and minimum quantity."}</span>
            <button disabled={!lots.length || !!busy} onClick={() => setFilling(true)} className="rounded-full bg-[#1F5B3A] px-5 py-2 font-semibold text-white disabled:opacity-40">Fill with a lot</button>
          </>}
        </Card>
      )}
      {filling && <ClaimModal request={r} lots={lots} busy={!!busy} onClose={() => setFilling(false)} onSubmit={async (lotId, price) => {
        const tokenId = BigInt(lotId);
        await approve(tokenId);
        await send("Fill buy request", { ...C.market, functionName: "claimBuyRequest", args: [BigInt(r.id), tokenId, price] });
        setFilling(false);
        void refetch();
      }} />}
    </>
  );
}
