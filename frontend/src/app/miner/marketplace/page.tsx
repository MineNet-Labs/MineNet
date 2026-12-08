"use client";

import Link from "next/link";
import { useState } from "react";
import { IconBuildingStore, IconHandStop, IconPlus, IconTag } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, type BadgeTone } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { confirmAction } from "@/components/ui/Confirm";
import { HrGate } from "@/components/chain/HrShell";
import { ClaimModal, ListLotModal, SELLABLE_LOTS_QUERY, useEscrowApproval, type BuyRequestRow, type SellableLot } from "@/components/chain/ListLotModal";
import { useChain } from "@/components/chain/useChain";
import { C, usd6 } from "@/lib/chain/contracts";
import { fmtGrams, fmtPrice, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type MyListing = { id: string; lot: { id: string; mineralName: string | null; quantity: string }; priceCurrency: string; priceModel: string; price: string; expiresAt: string; status: string; soldUsdValue: string | null; createdAt: string };
type Request = BuyRequestRow;
const tone: Record<string, BadgeTone> = { ACTIVE: "success", SOLD: "info", DELISTED: "neutral" };

/** Selling on-chain (Marketplace): list lots, reprice or withdraw listings, and fill buyers' open requests. */
export default function MarketplacePage() {
  return (
    <>
      <PageHeader title="Marketplace" subtitle="List lots for buyers to purchase into escrow, or fill a buyer's open request with one of your lots. Every action is signed by your wallet." />
      <HrGate what="sell on the marketplace">{(hr) => <Market org={hr.org!} />}</HrGate>
    </>
  );
}

function Market({ org }: { org: string }) {
  const { send, busy } = useChain();
  const approve = useEscrowApproval();
  const [tab, setTab] = useState("listings");
  const [listing, setListing] = useState(false);
  const [repricing, setRepricing] = useState<MyListing | null>(null);
  const [claiming, setClaiming] = useState<Request | null>(null);
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const { data, refetch } = useSubgraph<{ listings: MyListing[]; buyRequests: Request[]; lots: SellableLot[] }>(
    ["miner-market", org],
    `query($org: String!, $now: BigInt!) {
      listings(first: 300, where: { seller_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) { id lot { id mineralName quantity } priceCurrency priceModel price expiresAt status soldUsdValue createdAt }
      buyRequests(first: 200, where: { status: "OPEN", expiresAt_gt: $now }, orderBy: createdAt, orderDirection: desc) { id buyer { id } mineralName minQuantity maxQuantity maxPricePerKg minGradeBps expiresAt status }
      ${SELLABLE_LOTS_QUERY.replace(/^query\(\$org: String!\) \{ /, "").replace(/ \}$/, "")}
    }`,
    { org, now: String(now) },
    { refetchMs: 20_000 },
  );
  const listings = data?.listings ?? [];
  const requests = data?.buyRequests ?? [];
  const lots = data?.lots ?? [];
  const matching = (r: Request) => lots.filter((l) => l.mineralName === r.mineralName && !l.escrowLocked && !l.frozen && BigInt(l.quantity) >= BigInt(r.minQuantity));

  const delist = async (l: MyListing) => {
    if (!(await confirmAction({ title: `Withdraw listing #${l.id}?`, message: "Buyers can no longer buy it.", confirmLabel: "Withdraw", tone: "danger" }))) return;
    await send("Withdraw listing", { ...C.market, functionName: "delist", args: [BigInt(l.id)] }).then(() => refetch()).catch(() => {});
  };

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setListing(true)}>List a lot</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconTag} tone="green" label="Live listings" value={listings.filter((l) => l.status === "ACTIVE").length} delta="" note="lots for sale" />
        <StatCard deltaDir="none" icon={IconBuildingStore} tone="violet" label="Sold" value={fmtUsd6(listings.filter((l) => l.status === "SOLD").reduce((n, l) => n + BigInt(l.soldUsdValue ?? 0), BigInt(0)).toString())} delta="" note="through listings" />
        <StatCard deltaDir="none" icon={IconHandStop} tone="orange" label="Open buy requests" value={requests.length} delta="" note="from buyers" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={[{ key: "listings", label: "My listings", count: listings.length }, { key: "requests", label: "Buyers' requests", count: requests.length }]} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {!data ? <p className="px-3 text-sm text-ink/60">Reading the marketplace…</p> : tab === "listings" ? (
            listings.length === 0 ? <Empty>No listings yet.</Empty> : (
              <table className="w-full text-left text-sm">
                <thead className="bg-head"><tr>{["Listing", "Lot", "Price", "Open until", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium">#{l.id}<span className="block text-xs font-normal text-ink/60">{fmtTime(l.createdAt)}</span></td>
                      <td className="px-3"><Link href={`/explorer/lot/${l.lot.id}`} className="underline">Lot #{l.lot.id}</Link> {humanize(l.lot.mineralName)} · {fmtGrams(l.lot.quantity)}</td>
                      <td className="px-3">{fmtPrice(l)}</td>
                      <td className="px-3">{fmtTime(l.expiresAt)}</td>
                      <td className="px-3"><StatusBadge tone={tone[l.status] ?? "neutral"}>{humanize(l.status)}</StatusBadge></td>
                      <td className="px-3 text-right">
                        {l.status === "ACTIVE" && (
                          <span className="flex justify-end gap-2">
                            <button onClick={() => setRepricing(l)} className="text-xs font-medium text-[#1F5B3A] underline">Change price</button>
                            <button disabled={!!busy} onClick={() => void delist(l)} className="text-xs text-ink/60 underline">Withdraw</button>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : requests.length === 0 ? <Empty>No open buy requests from buyers right now.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Request", "Buyer", "Wants", "Max price / kg", "Min grade", "Until", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/miner/marketplace/offers/${r.id}`} className="hover:underline">#{r.id}</Link></td>
                    <td className="px-3 font-mono text-xs">{shortHex(r.buyer.id)}</td>
                    <td className="px-3">{humanize(r.mineralName)}<span className="block text-xs text-ink/60">{fmtGrams(r.minQuantity)} – {fmtGrams(r.maxQuantity)}</span></td>
                    <td className="px-3">{fmtUsd6(r.maxPricePerKg)}</td>
                    <td className="px-3">{r.minGradeBps ? `${r.minGradeBps / 100}%` : "—"}</td>
                    <td className="px-3">{fmtTime(r.expiresAt)}</td>
                    <td className="px-3 text-right"><button disabled={!matching(r).length} onClick={() => setClaiming(r)} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40" title={matching(r).length ? "" : "None of your lots matches"}>Fill with a lot</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {listing && <ListLotModal onClose={() => (setListing(false), void refetch())} />}

      {repricing && (
        <Modal title={`Change price · listing #${repricing.id}`} subtitle={`Now ${fmtPrice(repricing)}.`} onClose={() => setRepricing(null)} footer={<><CancelButton onClick={() => setRepricing(null)} /><SubmitButton form="price-form">{busy ? "Waiting for wallet…" : "Sign & update"}</SubmitButton></>}>
          <form id="price-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            void send("Update price", { ...C.market, functionName: "updatePrice", args: [BigInt(repricing.id), usd6(v.price)] }).then(() => (setRepricing(null), void refetch())).catch(() => {});
          }}>
            <Field label={`New price (USD${repricing.priceModel === "PER_KILOGRAM" ? " per kg" : ""})`}><input name="price" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
          </form>
        </Modal>
      )}

      {claiming && <ClaimModal request={claiming} lots={matching(claiming)} busy={!!busy} onClose={() => setClaiming(null)} onSubmit={async (lotId, price) => {
        const tokenId = BigInt(lotId);
        await approve(tokenId);
        await send("Fill buy request", { ...C.market, functionName: "claimBuyRequest", args: [BigInt(claiming.id), tokenId, price] });
        setClaiming(null);
        void refetch();
      }} />}
    </>
  );
}

