"use client";

import Link from "next/link";
import { useState } from "react";
import { IconBuildingStore, IconPackage, IconReceipt } from "@tabler/icons-react";
import { PageHeader, StatusBadge, toast } from "@/components/ui";
import { ChainGate, EvidenceFiles, Go, In, Panel, Sel, StorageNotice, useMe } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { Addr, ChainStatus, LotLink } from "@/components/explorer/common";
import { C, Condition, USDC, id, kgToGrams } from "@/lib/chain/contracts";
import { buildPDF } from "@/lib/pdf";
import { fmtAmount, fmtBps, fmtDateTime, fmtGrams, fmtPrice, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph, type ListingSummary } from "@/lib/subgraph";
import { formatUnits } from "viem";

type Listing = ListingSummary & { termsHash: string; deliveryWindow: string; lot: ListingSummary["lot"] & { site: { district: string; province: string } | null; history: { dataHash: string }[] } };
type Shipment = { id: string; status: string; consignee: { id: string }; carrier: { id: string }; shipper: { id: string }; eta: string; podHash: string | null; dispatchedWeights: string[] | null; createdAt: string };
type Order = {
  id: string;
  status: string;
  amount: string;
  usdValue: string;
  deliveryDeadline: string;
  deliveredAt: string | null;
  createdAt: string;
  seller: { id: string };
  lot: { id: string; mineralName: string | null; quantity: string; shipments: Shipment[] };
};
type Data = { listings: Listing[]; orders: Order[] };
const QUERY = `query($me: String!, $now: BigInt!) {
  listings(first: 50, where: { status: "ACTIVE", expiresAt_gt: $now }, orderBy: createdAt, orderDirection: desc) {
    id price priceCurrency priceModel status expiresAt createdAt termsHash deliveryWindow seller { id }
    lot { id mineralName quantity attestedGradeBps declaredGradeBps site { district province } history(first: 1, orderBy: index) { dataHash } }
  }
  orders(where: { buyer: $me }, orderBy: createdAt, orderDirection: desc) {
    id status amount usdValue deliveryDeadline deliveredAt createdAt seller { id }
    lot { id mineralName quantity shipments(orderBy: createdAt, orderDirection: desc) { id status consignee { id } carrier { id } shipper { id } eta podHash dispatchedWeights createdAt } }
  }
}`;

/** The buyer on-chain: buy listed lots into escrow, confirm delivery, get the receipt, release payment. */
export default function TradeOnchainPage() {
  return (
    <>
      <PageHeader title="On-chain trading" subtitle="Buy inspected lots with USDC held in escrow; confirm delivery to release payment and get a verifiable receipt." crumb={{ icon: IconBuildingStore, label: "On-chain" }} />
      <ChainGate what="buy lots on-chain">
        <Console />
      </ChainGate>
    </>
  );
}

function Console() {
  const me = useMe();
  const { address } = useChain();
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const { data } = useSubgraph<Data>(["trade-console", address], QUERY, { me: address ?? "", now: String(now) }, { enabled: Boolean(address), refetchMs: 15_000 });
  const buyer = me.has("BUYER") || me.has("REFINERY");
  return (
    <div className="space-y-5">
      <StorageNotice />
      {!buyer && <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Buying needs the BUYER (or REFINERY) role. RMB registers buyer companies on-chain; you can still browse the listings.</p>}
      <ListingsPanel listings={(data?.listings ?? []).filter((l) => l.seller.id !== address)} canBuy={buyer} />
      <OrdersPanel orders={data?.orders ?? []} />
    </div>
  );
}

/* ------------------------------------------------------------- listings */

function ListingsPanel({ listings, canBuy }: { listings: Listing[]; canBuy: boolean }) {
  const { send, read, busy, address } = useChain();
  const buy = async (l: Listing) => {
    const total = await read<bigint>({ ...C.market, functionName: "quoteListing", args: [BigInt(l.id)] });
    const max = total + total / BigInt(100); // 1% headroom for the exchange rate between quote and inclusion
    const balance = await read<bigint>({ ...USDC, functionName: "balanceOf", args: [address] });
    if (balance < max) return toast(`You need ${formatUnits(max, USDC.decimals)} USDC and hold ${formatUnits(balance, USDC.decimals)}. Get test USDC at faucet.circle.com (Base Sepolia).`, "error");
    const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [address, C.market.address] });
    if (allowance < max) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.market.address, max] });
    await send("Buy lot", { ...C.market, functionName: "buyListing", args: [BigInt(l.id), max] });
  };
  return (
    <Panel title="Lots for sale" icon={IconBuildingStore} hint="Every listed lot passed an independent inspection. Payment is held in escrow until you confirm delivery.">
      {!listings.length ? (
        <p className="text-sm text-ink/60">No lots listed right now.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-page text-left text-ink/65">{["Lot", "Quantity", "Grade", "Origin", "Price", "Terms", "Seller", ""].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                  <td className="px-3 py-3"><LotLink id={l.lot.id} mineral={l.lot.mineralName} /></td>
                  <td className="px-3">{fmtGrams(l.lot.quantity)}</td>
                  <td className="px-3">{fmtBps(l.lot.attestedGradeBps ?? l.lot.declaredGradeBps)}</td>
                  <td className="px-3">{l.lot.site ? `${l.lot.site.district}, ${l.lot.site.province}` : "—"}</td>
                  <td className="px-3 font-medium">{fmtPrice(l)}<span className="block text-xs font-normal text-ink/55">deliver within {Math.round(Number(l.deliveryWindow) / 86_400)} days · open until {fmtTime(l.expiresAt)}</span></td>
                  <td className="px-3"><EvidenceFiles anchor={l.termsHash} compact /></td>
                  <td className="px-3"><Addr a={l.seller.id} /></td>
                  <td className="px-3 py-3">{canBuy && <button disabled={!!busy} onClick={() => void buy(l).catch(() => {})} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{busy === "Approve USDC" || busy === "Buy lot" ? "Working…" : "Buy"}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/* --------------------------------------------------------------- orders */

function OrdersPanel({ orders }: { orders: Order[] }) {
  const [confirming, setConfirming] = useState<{ order: Order; shipment: Shipment } | null>(null);
  const { send, busy, address } = useChain();
  return (
    <Panel title="Your orders" icon={IconPackage} hint="When the carrier marks the shipment arrived, weigh it, check the seal and confirm delivery: that records the proof of delivery and releases payment.">
      {!orders.length ? (
        <p className="text-sm text-ink/60">No orders yet.</p>
      ) : (
        <ul className="grid gap-3">
          {orders.map((o) => {
            const sh = o.lot.shipments[0];
            const toMe = Boolean(sh) && sh.consignee.id === address;
            return (
              <li key={o.id} className="grid gap-2 rounded-xl border border-gray-100 p-4 text-sm">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">Order #{o.id} · <LotLink id={o.lot.id} mineral={o.lot.mineralName} /> · {fmtGrams(o.lot.quantity)}</span>
                  <ChainStatus status={o.status} />
                </span>
                <span className="text-ink/65">Paid {fmtAmount(o.amount, "USD")} USDC ({fmtUsd6(o.usdValue)}) to escrow · seller <Addr a={o.seller.id} /> · deliver by {fmtTime(o.deliveryDeadline)}</span>
                {!sh ? (
                  <span className="text-ink/60">Waiting for the seller to book a shipment.</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-2">Shipment #{sh.id} <ChainStatus status={sh.status} /> · carrier <Addr a={sh.carrier.id} /> · ETA {fmtTime(sh.eta)}</span>
                )}
                <span className="flex flex-wrap gap-2">
                  {toMe && sh.status === "ARRIVED" && o.status === "ACTIVE" && (
                    <button onClick={() => setConfirming({ order: o, shipment: sh })} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-semibold text-white">Confirm delivery</button>
                  )}
                  {sh?.status === "DELIVERED" && o.status === "ACTIVE" && (
                    <button disabled={!!busy} onClick={() => void send("Release payment", { ...C.escrow, functionName: "releaseFunds", args: [BigInt(o.id)] }).catch(() => {})} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-semibold text-white">Release payment</button>
                  )}
                  {sh?.podHash && !/^0x0+$/.test(sh.podHash) && (
                    <Link href={`/receipts/${sh.podHash}`} className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-4 py-1.5 text-xs font-semibold text-[#1F5B3A]"><IconReceipt className="size-4" /> Delivery receipt</Link>
                  )}
                </span>
                {confirming?.order.id === o.id && <ConfirmDelivery order={o} shipment={confirming.shipment} onDone={() => setConfirming(null)} />}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/**
 * The buyer's delivery confirmation: weigh, check the seal and condition, then
 * (1) a PDF receipt with every detail is pinned publicly to IPFS, (2) its anchor
 * goes on-chain as the shipment's proof of delivery (custody moves to the buyer),
 * (3) escrow pays the seller. Anyone can verify the receipt at /receipts/<anchor>.
 */
function ConfirmDelivery({ order, shipment, onDone }: { order: Order; shipment: Shipment; onDone: () => void }) {
  const { send, busy, address } = useChain();
  const anchor = useAnchor();
  const dispatched = shipment.dispatchedWeights?.[0];
  const [v, setV] = useState({ kg: String(Number(dispatched ?? order.lot.quantity) / 1000), seal: "", condition: "Good", remarks: "", release: "yes" });
  const [receipt, setReceipt] = useState<string | null>(null);

  return (
    <form
      className="mt-2 grid gap-3 rounded-2xl bg-page p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const at = new Date();
        const lines = [
          `Receipt for order #${order.id} (MineNet EscrowManager, Base Sepolia)`,
          `Issued ${at.toUTCString()}`,
          "",
          "LOT",
          `Lot passport #${order.lot.id} · ${humanize(order.lot.mineralName)}`,
          `Quantity on record: ${fmtGrams(order.lot.quantity)}${dispatched ? ` · dispatched: ${fmtGrams(dispatched)}` : ""}`,
          `Received weight: ${v.kg} kg`,
          `Seal checked: ${v.seal}`,
          `Condition on arrival: ${v.condition}`,
          `Remarks: ${v.remarks || "none"}`,
          "",
          "PARTIES",
          `Buyer (consignee, signed this receipt): ${address}`,
          `Seller: ${order.seller.id}`,
          `Carrier: ${shipment.carrier.id}`,
          `Shipped by: ${shipment.shipper.id}`,
          "",
          "SHIPMENT AND PAYMENT",
          `Shipment #${shipment.id} · booked ${fmtDateTime(shipment.createdAt)} · ETA ${fmtTime(shipment.eta)}`,
          `Escrowed: ${fmtAmount(order.amount, "USD")} USDC (${fmtUsd6(order.usdValue)}) · ordered ${fmtDateTime(order.createdAt)}`,
          `Payment release on confirmation: ${v.release === "yes" && v.condition === "Good" ? "yes" : "no (held in escrow)"}`,
          "",
          "VERIFICATION",
          "This receipt is pinned to IPFS. The sha256 of its evidence manifest is recorded on-chain as the",
          "shipment's proof of delivery (DeliveryManager.confirmDelivery podHash). Check it at",
          `${typeof window !== "undefined" ? window.location.origin : ""}/receipts/<that hash>.`,
        ];
        const pdf = buildPDF("MineNet delivery receipt", lines);
        const file = new File([pdf], `minenet-receipt-order-${order.id}.pdf`, { type: "application/pdf" });
        const data = { orderId: order.id, shipmentId: shipment.id, lotId: order.lot.id, mineral: order.lot.mineralName, receivedKg: v.kg, seal: v.seal, condition: v.condition, remarks: v.remarks, buyer: address, seller: order.seller.id, carrier: shipment.carrier.id, escrowAmount: order.amount, escrowUsd6: order.usdValue, issuedAt: at.toISOString() };
        const podHash = await anchor("DELIVERY_RECEIPT", { files: [{ file, docType: "DeliveryReceipt" }], data, visibility: "PUBLIC" });
        const res = await send("Confirm delivery", { ...C.delivery, functionName: "confirmDelivery", args: [BigInt(shipment.id), [kgToGrams(v.kg)], id(`SEAL:${v.seal}`), Condition[v.condition as keyof typeof Condition], podHash] });
        if (res.result === false) {
          toast("Weight or seal did not match: the mismatch is recorded, the lot is flagged and the shipment is on hold. Payment stays in escrow.", "error");
          return onDone();
        }
        setReceipt(podHash);
        if (v.release === "yes" && v.condition === "Good") await send("Release payment", { ...C.escrow, functionName: "releaseFunds", args: [BigInt(order.id)] });
      }}
    >
      {receipt ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge tone="success">Delivered</StatusBadge> Receipt anchored on-chain ({shortHex(receipt)}).
          <Link href={`/receipts/${receipt}`} className="font-semibold text-[#1F5B3A] underline">Open the receipt</Link>
          <button type="button" onClick={onDone} className="text-ink/60 underline">Close</button>
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <In label="Weight received (kg)" value={v.kg} onChange={(e) => setV({ ...v, kg: e.target.value })} required inputMode="decimal" hint="Weighed on your scale" />
            <In label="Seal number found" value={v.seal} onChange={(e) => setV({ ...v, seal: e.target.value })} required hint="Must match the seal applied at dispatch" />
            <Sel label="Condition" value={v.condition} onChange={(e) => setV({ ...v, condition: e.target.value })} options={[["Good", "Good"], ["Damaged", "Damaged"], ["SealBroken", "Seal broken"]]} />
          </div>
          <In label="Remarks" value={v.remarks} onChange={(e) => setV({ ...v, remarks: e.target.value })} />
          <Sel label="After confirming" value={v.release} onChange={(e) => setV({ ...v, release: e.target.value })} options={[["yes", "Release payment to the seller now"], ["no", "Keep payment in escrow (dispute window)"]]} />
          <p className="text-xs text-ink/55">The receipt (PDF and its data) is published on IPFS so a bank or auditor can verify it; it contains the order, weights, seal, condition and wallet addresses.</p>
          <div className="flex gap-2"><Go busy={busy === "Confirm delivery" || busy === "Release payment"}>Confirm delivery</Go><button type="button" onClick={onDone} className="rounded-full border border-gray-200 px-4 text-sm">Cancel</button></div>
        </>
      )}
    </form>
  );
}
