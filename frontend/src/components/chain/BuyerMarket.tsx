"use client";

// Buying on the Marketplace: listed lots (buy now into escrow, or make a
// private offer) and the company's buy requests (post with a USDC deposit,
// cancel to get the rest back).

import Link from "next/link";
import { useState } from "react";
import { IconBuildingStore, IconHandStop, IconPlus, IconReceipt } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { confirmAction } from "@/components/ui/Confirm";
import { EvidenceFiles, FilePicker, type PickedFile } from "./ChainUI";
import { MakeOfferModal } from "./OfferForms";
import { useAnchor, useChain } from "./useChain";
import { C, MINERALS, USDC, daysFromNow, id, kgToGrams, usd6 } from "@/lib/chain/contracts";
import { fmtBps, fmtGrams, fmtPrice, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { formatUnits, zeroHash, type Address } from "viem";

type Listing = { id: string; price: string; priceCurrency: string; priceModel: string; expiresAt: string; deliveryWindow: string; termsHash: string; seller: { id: string; organization: { id: string } | null }; lot: { id: string; mineralName: string | null; quantity: string; attestedGradeBps: number | null; declaredGradeBps: number | null; site: { district: string; province: string } | null } };
type MyRequest = { id: string; mineralName: string; minQuantity: string; maxQuantity: string; maxPricePerKg: string; minGradeBps: number; expiresAt: string; status: string; lot: { id: string } | null; pricePerKg: string | null; total: string | null; order: { id: string } | null; createdAt: string };

/** Lots for sale and the company's buy requests, for a buyer or refinery wallet. */
export function BuyerMarket({ org, me, initialTab = "listings" }: { org: string; me: Address; initialTab?: "listings" | "requests" }) {
  const { send, read, busy } = useChain();
  const [tab, setTab] = useState<string>(initialTab);
  const [offerFor, setOfferFor] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const { data, refetch } = useSubgraph<{ listings: Listing[]; buyRequests: MyRequest[] }>(
    ["buyer-market", org],
    `query($org: String!, $now: BigInt!) {
      listings(first: 200, where: { status: "ACTIVE", expiresAt_gt: $now }, orderBy: createdAt, orderDirection: desc) {
        id price priceCurrency priceModel expiresAt deliveryWindow termsHash seller { id organization { id } }
        lot { id mineralName quantity attestedGradeBps declaredGradeBps site { district province } }
      }
      buyRequests(first: 200, where: { buyer_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) {
        id mineralName minQuantity maxQuantity maxPricePerKg minGradeBps expiresAt status lot { id } pricePerKg total order { id } createdAt
      }
    }`,
    { org, now: String(now) },
    { refetchMs: 20_000 },
  );
  const listings = (data?.listings ?? []).filter((l) => l.seller.organization?.id !== org);
  const requests = data?.buyRequests ?? [];

  const buy = async (l: Listing) => {
    const total = await read<bigint>({ ...C.market, functionName: "quoteListing", args: [BigInt(l.id)] });
    const max = total + total / BigInt(100); // 1% headroom for the rate between quote and inclusion
    const balance = await read<bigint>({ ...USDC, functionName: "balanceOf", args: [me] });
    if (balance < max) return void toast(`You need ${formatUnits(max, USDC.decimals)} USDC and hold ${formatUnits(balance, USDC.decimals)}.`, "error");
    if (!(await confirmAction({ title: `Buy lot #${l.lot.id}?`, message: `About ${formatUnits(total, USDC.decimals)} USDC moves into escrow. It is paid to the seller once you confirm delivery.`, confirmLabel: "Buy" }))) return;
    const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [me, C.market.address] });
    if (allowance < max) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.market.address, max] });
    await send("Buy lot", { ...C.market, functionName: "buyListing", args: [BigInt(l.id), max] });
    void refetch();
  };
  const cancel = async (r: MyRequest) => {
    if (!(await confirmAction({ title: `Cancel buy request #${r.id}?`, message: "The unused deposit is credited back; withdraw it from Payments.", confirmLabel: "Cancel request", tone: "danger" }))) return;
    await send("Cancel buy request", { ...C.market, functionName: "cancelBuyRequest", args: [BigInt(r.id)] }).then(() => refetch()).catch(() => {});
  };

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setRequesting(true)}>Post a buy request</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconBuildingStore} tone="green" label="Lots for sale" value={listings.length} delta="" note="inspected, escrow-backed" />
        <StatCard deltaDir="none" icon={IconHandStop} tone="orange" label="Open requests" value={requests.filter((r) => r.status === "OPEN").length} delta="" note="yours" />
        <StatCard deltaDir="none" icon={IconReceipt} tone="violet" label="Filled requests" value={requests.filter((r) => r.lot).length} delta="" note="became orders" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs value={tab} onChange={setTab} items={[{ key: "listings", label: "Lots for sale", count: listings.length }, { key: "requests", label: "My buy requests", count: requests.length }]} /></div>
        <div className="overflow-x-auto px-2 py-4">
          {!data ? <p className="px-3 text-sm text-ink/60">Reading the marketplace…</p> : tab === "listings" ? (
            listings.length === 0 ? <Empty>No lots listed right now. Post a buy request and sellers can fill it.</Empty> : (
              <table className="w-full text-left text-sm">
                <thead className="bg-head"><tr>{["Lot", "Quantity", "Grade", "Origin", "Price", "Terms", "Seller", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium"><Link href={`/explorer/lot/${l.lot.id}`} className="hover:underline">Lot #{l.lot.id}</Link><span className="block text-xs font-normal text-ink/60">{humanize(l.lot.mineralName)}</span></td>
                      <td className="px-3">{fmtGrams(l.lot.quantity)}</td>
                      <td className="px-3">{l.lot.attestedGradeBps != null ? `${fmtBps(l.lot.attestedGradeBps)} attested` : l.lot.declaredGradeBps != null ? `${fmtBps(l.lot.declaredGradeBps)} declared` : "—"}</td>
                      <td className="px-3">{l.lot.site ? `${l.lot.site.district}, ${l.lot.site.province}` : "—"}</td>
                      <td className="px-3">{fmtPrice(l)}<span className="block text-xs text-ink/60">delivery {Number(l.deliveryWindow) / 86_400} d · until {fmtTime(l.expiresAt)}</span></td>
                      <td className="px-3">{/^0x0+$/.test(l.termsHash) ? "—" : <EvidenceFiles anchor={l.termsHash} compact />}</td>
                      <td className="px-3 font-mono text-xs">{shortHex(l.seller.id)}</td>
                      <td className="px-3 text-right">
                        <span className="flex justify-end gap-2">
                          <button disabled={!!busy} onClick={() => void buy(l).catch(() => {})} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40">Buy</button>
                          <button onClick={() => setOfferFor(l.lot.id)} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs">Make offer</button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : requests.length === 0 ? <Empty>You have not posted a buy request.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Request", "Wants", "Max / kg", "Min grade", "Until", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/trade/requests/${r.id}`} className="hover:underline">#{r.id}</Link><span className="block text-xs font-normal text-ink/60">{fmtTime(r.createdAt)}</span></td>
                    <td className="px-3">{humanize(r.mineralName)}<span className="block text-xs text-ink/60">{fmtGrams(r.minQuantity)} – {fmtGrams(r.maxQuantity)}</span></td>
                    <td className="px-3">{fmtUsd6(r.maxPricePerKg)}</td>
                    <td className="px-3">{r.minGradeBps ? fmtBps(r.minGradeBps) : "—"}</td>
                    <td className="px-3">{fmtTime(r.expiresAt)}</td>
                    <td className="px-3"><StatusBadge tone={r.status === "OPEN" ? "pending" : r.status === "FILLED" ? "success" : "neutral"}>{humanize(r.status)}</StatusBadge>{r.order && <Link href={`/trade/orders/${r.order.id}`} className="ml-2 text-xs underline">order #{r.order.id}</Link>}</td>
                    <td className="px-3 text-right">{r.status === "OPEN" && <button disabled={!!busy} onClick={() => void cancel(r)} className="text-xs text-ink/60 underline">Cancel</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {offerFor && <MakeOfferModal side="buyer" lotId={offerFor} onClose={() => setOfferFor(null)} />}
      {requesting && <BuyRequestModal me={me} onClose={() => setRequesting(false)} onDone={() => (setTab("requests"), void refetch())} />}
    </>
  );
}

/** Posts a buy request; the maximum payment is deposited in USDC up front. */
export function BuyRequestModal({ me, onClose, onDone }: { me: Address; onClose: () => void; onDone: () => void }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Modal title="Post a buy request" subtitle="Sellers fill it with their inspected lots. The maximum payment (max price × max quantity) is deposited in USDC; what is not used comes back." onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="request-form">{busy ? "Waiting for wallet…" : "Sign & post"}</SubmitButton></>}>
      <form id="request-form" className="grid grid-cols-2 gap-4" onSubmit={(e) => {
        const v = formValues(e);
        const minQty = kgToGrams(v.minKg);
        const maxQty = kgToGrams(v.maxKg);
        if (maxQty < minQty) return toast("Maximum must be at least the minimum", "error");
        void (async () => {
          const maxPricePerKg = usd6(v.price);
          const deposit = await read<bigint>({ ...C.market, functionName: "requestDeposit", args: [maxPricePerKg, maxQty] });
          const balance = await read<bigint>({ ...USDC, functionName: "balanceOf", args: [me] });
          if (balance < deposit) return void toast(`The deposit is ${formatUnits(deposit, USDC.decimals)} USDC; you hold ${formatUnits(balance, USDC.decimals)}.`, "error");
          const termsHash = files.length || v.terms ? await anchor("BUY_REQUEST_TERMS", { files, data: { terms: v.terms }, visibility: "PUBLIC" }) : zeroHash;
          const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [me, C.market.address] });
          if (allowance < deposit) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.market.address, deposit] });
          await send("Post buy request", {
            ...C.market,
            functionName: "createBuyRequest",
            args: [{ mineralType: id(v.mineral), paymentToken: USDC.address, minQty, maxQty, maxPricePerKg, minGradeBps: Math.round(Number(v.grade || 0) * 100), deliveryWindow: Number(v.delivery) * 86_400, expiresAt: daysFromNow(Number(v.valid)), termsHash }],
          });
          onClose();
          onDone();
        })().catch(() => {});
      }}>
        <Field label="Mineral"><Select name="mineral" defaultValue="CASSITERITE">{MINERALS.map((m) => <option key={m} value={m}>{humanize(m)}</option>)}</Select></Field>
        <Field label="Max price per kg (USD)"><input name="price" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
        <Field label="Min quantity (kg)"><input name="minKg" type="number" min="0.001" step="0.001" required className={inputClass} /></Field>
        <Field label="Max quantity (kg)"><input name="maxKg" type="number" min="0.001" step="0.001" required className={inputClass} /></Field>
        <Field label="Min grade (%)"><input name="grade" type="number" min={0} max={100} step="0.01" className={inputClass} /></Field>
        <Field label="Delivery within (days)"><input name="delivery" type="number" min={1} max={180} required defaultValue={21} className={inputClass} /></Field>
        <Field label="Open for (days)"><input name="valid" type="number" min={1} max={180} required defaultValue={30} className={inputClass} /></Field>
        <Field label="Terms (public, optional)" className="col-span-2"><textarea name="terms" rows={2} className={`${inputClass} h-auto py-3`} /></Field>
        <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Purchase terms" label="Terms documents (optional)" /></div>
      </form>
    </Modal>
  );
}
