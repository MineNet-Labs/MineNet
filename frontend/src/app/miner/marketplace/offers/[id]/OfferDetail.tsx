"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { ClaimModal, SELLABLE_LOTS_QUERY, useEscrowApproval, type BuyRequestRow, type SellableLot } from "@/components/chain/ListLotModal";
import { useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { fmtGrams, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type Detail = BuyRequestRow & { lot: { id: string } | null; pricePerKg: string | null; total: string | null; order: { id: string; status: string } | null; createdAt: string };

/** A buyer's request on-chain (Marketplace BuyRequest): terms, status, and filling it with one of your lots. */
export function OfferDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Link href="/miner/marketplace" className="mb-4 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Marketplace</Link>
      <HrGate what="see this request">{(hr) => <RequestView org={hr.org!} requestId={decodeURIComponent(id)} />}</HrGate>
    </>
  );
}

function RequestView({ org, requestId }: { org: string; requestId: string }) {
  const { send, busy } = useChain();
  const approve = useEscrowApproval();
  const [filling, setFilling] = useState(false);
  const { data, refetch } = useSubgraph<{ buyRequest: Detail | null; lots: SellableLot[] }>(
    ["buy-request", requestId, org],
    `query($id: ID!, $org: String!) {
      buyRequest(id: $id) { id buyer { id } mineralName minQuantity maxQuantity maxPricePerKg minGradeBps expiresAt status lot { id } pricePerKg total order { id status } createdAt }
      ${SELLABLE_LOTS_QUERY.replace(/^query\(\$org: String!\) \{ /, "").replace(/ \}$/, "")}
    }`,
    { id: requestId, org },
    { refetchMs: 20_000 },
  );
  if (!data) return <p className="text-sm text-ink/60">Reading the request…</p>;
  const r = data.buyRequest;
  if (!r) return <Empty>Buy request #{requestId} doesn&apos;t exist on-chain.</Empty>;
  const lots = data.lots.filter((l) => l.mineralName === r.mineralName && !l.escrowLocked && !l.frozen && BigInt(l.quantity) >= BigInt(r.minQuantity));

  return (
    <>
      <PageHeader title={`Buy request #${r.id}`} subtitle={`${humanize(r.mineralName)} · from ${shortHex(r.buyer.id)} · opened ${fmtTime(r.createdAt)}`} />
      <Card className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
        <p>Status <StatusBadge tone={r.status === "OPEN" ? "success" : r.status === "FILLED" ? "info" : "neutral"}>{humanize(r.status)}</StatusBadge></p>
        <p>Quantity {fmtGrams(r.minQuantity)} to {fmtGrams(r.maxQuantity)}</p>
        <p>Pays at most {fmtUsd6(r.maxPricePerKg)} per kg</p>
        <p>Minimum grade {r.minGradeBps ? `${r.minGradeBps / 100}%` : "none"}</p>
        <p>Open until {fmtTime(r.expiresAt)}</p>
        {r.lot && <p>Filled with <Link href={`/explorer/lot/${r.lot.id}`} className="underline">lot #{r.lot.id}</Link> at {fmtUsd6(r.pricePerKg)} / kg ({fmtUsd6(r.total)})</p>}
      </Card>
      {r.status === "OPEN" && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
          <span>{lots.length ? `${lots.length} of your lots match this request.` : "None of your lots matches the mineral and minimum quantity."}</span>
          <button disabled={!lots.length || !!busy} onClick={() => setFilling(true)} className="rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Fill with a lot</button>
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
