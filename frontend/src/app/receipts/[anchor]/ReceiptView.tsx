"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { IconArrowLeft, IconCircleCheck, IconCircleX, IconExternalLink, IconPrinter } from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { Addr, ChainStatus, Fact, LotLink, Loading, Notice, Tx, W, card } from "@/components/explorer/common";
import { API_URL, resolveEvidence } from "@/lib/api";
import { fmtAmount, fmtDateTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type Chain = {
  shipmentDelivereds: { shipmentId: string; at: string; onTime: boolean; transactionHash: string }[];
};
type Shipment = { shipment: { id: string; status: string; shipper: { id: string }; carrier: { id: string }; consignee: { id: string }; lots: { id: string; mineralName: string | null; orders: { id: string; status: string; amount: string; usdValue: string; buyer: { id: string }; seller: { id: string } }[] }[] } | null };
type Settled = { orderSettleds: { transactionHash: string; blockTimestamp: string }[] };

const isAnchor = (s: string) => /^0x[0-9a-fA-F]{64}$/.test(s);

/**
 * Public delivery receipt. Three independent checks: the IPFS manifest hashes to
 * the anchor; the anchor is the shipment's on-chain proof of delivery; and the
 * escrow order settled. The PDF itself is served from IPFS.
 */
export function ReceiptView() {
  const anchor = decodeURIComponent(useParams<{ anchor: string }>().anchor).toLowerCase();
  const valid = isAnchor(anchor);
  const ev = useQuery({ queryKey: ["receipt-evidence", anchor], queryFn: () => resolveEvidence(anchor), enabled: valid && Boolean(API_URL), retry: 1 });
  const chain = useSubgraph<Chain>(["receipt-chain", anchor], `query($a: Bytes!) { shipmentDelivereds(where: { podHash: $a }) { shipmentId at onTime transactionHash } }`, { a: anchor }, { enabled: valid });
  const delivered = chain.data?.shipmentDelivereds[0];
  const ship = useSubgraph<Shipment>(
    ["receipt-shipment", delivered?.shipmentId],
    `query($id: ID!) { shipment(id: $id) { id status shipper { id } carrier { id } consignee { id } lots { id mineralName orders(orderBy: createdAt, orderDirection: desc) { id status amount usdValue buyer { id } seller { id } } } } }`,
    { id: delivered?.shipmentId ?? "" },
    { enabled: Boolean(delivered) },
  );
  const s = ship.data?.shipment;
  const lot = s?.lots[0];
  const order = lot?.orders.find((o) => o.buyer.id === s?.consignee.id);
  const settled = useSubgraph<Settled>(["receipt-settled", order?.id], `query($id: BigInt!) { orderSettleds(where: { orderId: $id }) { transactionHash blockTimestamp } }`, { id: order?.id ?? "0" }, { enabled: Boolean(order) });

  const m = ev.data?.manifest;
  const data = (m?.data ?? {}) as Record<string, string>;
  const pdf = m?.files?.find((f) => f.mimeType === "application/pdf") ?? m?.files?.[0];
  const gatewayBase = ev.data?.gatewayUrl ? ev.data.gatewayUrl.slice(0, ev.data.gatewayUrl.indexOf("/ipfs/") + 6) : null;
  const pdfUrl = pdf?.cid && gatewayBase ? `${gatewayBase}${pdf.cid}` : null;

  const checks: [string, boolean | undefined][] = [
    ["Receipt on IPFS matches this hash", ev.data ? Boolean(ev.data.verified) : undefined],
    ["Recorded on-chain as the shipment's proof of delivery", chain.data ? Boolean(delivered) : undefined],
    ["Escrow payment released to the seller", order ? order.status === "SETTLED" : undefined],
  ];

  return (
    <PublicShell>
      <section className={`${W} pt-10 pb-14`}>
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/explorer" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Explorer</Link>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm"><IconPrinter className="size-4" /> Print</button>
        </div>
        {!valid ? (
          <div className="mt-6"><Notice>This is not a receipt reference (expected a 32-byte hash).</Notice></div>
        ) : (
          <div className={`${card} mt-6 p-6 lg:p-10`}>
            <p className="text-sm text-ink/55">MineNet delivery receipt</p>
            <h1 className="mt-1 text-3xl font-bold">{order ? `Order #${order.id}` : data.orderId ? `Order #${data.orderId}` : "Delivery receipt"}{lot && <span className="text-ink/50"> · lot #{lot.id}</span>}</h1>
            <p className="mt-2 font-mono text-xs break-all text-ink/55">{anchor}</p>

            <ul className="mt-6 grid gap-2">
              {checks.map(([label, ok]) => (
                <li key={label} className="flex items-center gap-2 text-sm">
                  {ok === undefined ? <span className="size-5 animate-pulse rounded-full bg-gray-200" /> : ok ? <IconCircleCheck className="size-5 text-success" /> : <IconCircleX className="size-5 text-danger" />}
                  {label}
                </li>
              ))}
            </ul>

            {(ev.isLoading || chain.isLoading) && <Loading />}
            {!API_URL && <div className="mt-4"><Notice>Document storage is not configured, so the receipt file can&apos;t be fetched here; the on-chain checks still apply.</Notice></div>}

            <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
              <Fact label="Lot">{lot ? <LotLink id={lot.id} mineral={lot.mineralName} /> : data.lotId ? `#${data.lotId}` : "—"}</Fact>
              <Fact label="Received weight">{data.receivedKg ? `${data.receivedKg} kg` : "—"}</Fact>
              <Fact label="Seal checked">{data.seal ?? "—"}</Fact>
              <Fact label="Condition">{humanize(data.condition?.toUpperCase?.())}</Fact>
              <Fact label="Buyer">{s ? <Addr a={s.consignee.id} /> : data.buyer ? <Addr a={data.buyer} /> : "—"}</Fact>
              <Fact label="Seller">{order ? <Addr a={order.seller.id} /> : data.seller ? <Addr a={data.seller} /> : "—"}</Fact>
              <Fact label="Carrier">{s ? <Addr a={s.carrier.id} /> : data.carrier ? <Addr a={data.carrier} /> : "—"}</Fact>
              <Fact label="Shipment">{s ? <span className="flex items-center gap-2">#{s.id} <ChainStatus status={s.status} /></span> : "—"}</Fact>
              <Fact label="Escrowed">{order ? `${fmtAmount(order.amount, "USD")} USDC (${fmtUsd6(order.usdValue)})` : "—"}</Fact>
              <Fact label="Order status">{order ? <ChainStatus status={order.status} /> : "—"}</Fact>
              <Fact label="Delivered">{delivered ? `${fmtDateTime(delivered.at)}${delivered.onTime ? " · on time" : " · late"}` : "—"}</Fact>
              <Fact label="Remarks">{data.remarks || "—"}</Fact>
              <Fact label="Delivery tx">{delivered ? <Tx hash={delivered.transactionHash} /> : "—"}</Fact>
              <Fact label="Payment tx">{settled.data?.orderSettleds[0] ? <Tx hash={settled.data.orderSettleds[0].transactionHash} /> : "—"}</Fact>
              <Fact label="IPFS manifest">{ev.data?.gatewayUrl ? <a href={ev.data.gatewayUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#1F5B3A] hover:underline">{shortHex(ev.data.cid ?? "")} <IconExternalLink className="size-3.5" /></a> : "—"}</Fact>
              <Fact label="Issued">{data.issuedAt ? new Date(data.issuedAt).toUTCString() : "—"}</Fact>
            </div>

            {pdfUrl && (
              <div className="mt-8 print:hidden">
                <p className="mb-2 flex items-center justify-between text-sm font-semibold">Receipt document <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-normal text-[#1F5B3A] hover:underline">Open from IPFS <IconExternalLink className="size-3.5" /></a></p>
                <iframe src={pdfUrl} title="Delivery receipt PDF" className="h-[70vh] w-full rounded-xl border border-gray-200" />
              </div>
            )}
            <p className="mt-6 text-xs text-ink/50">Verify independently: the sha256 of the IPFS manifest equals the hash above, and DeliveryManager on Base Sepolia emitted ShipmentDelivered with this podHash.</p>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
