"use client";

import Link from "next/link";
import { IconLink } from "@tabler/icons-react";
import { Addr, EmptyRow, LotLink, SyncStatus, TH, W, card } from "@/components/explorer/common";
import { SUBGRAPH_URL, fmtBps, fmtGrams, fmtPrice, fmtTime, useSubgraph, type ListingSummary } from "@/lib/subgraph";

const QUERY = `{
  listings(first: 20, where: { status: "ACTIVE" }, orderBy: createdAt, orderDirection: desc) {
    id price priceCurrency priceModel status expiresAt createdAt seller { id }
    lot { id mineralName quantity attestedGradeBps declaredGradeBps }
  }
}`;

/** An ACTIVE listing past its expiry can no longer be bought. Runs only on fetched data (in the browser). */
const isOpen = (l: ListingSummary) => Number(l.expiresAt) * 1000 > Date.now();

/** Active Marketplace listings straight from the chain (market page). */
export function OnChainListings() {
  const { data, isLoading, error } = useSubgraph<{ listings: ListingSummary[] }>(["market-listings"], QUERY);
  if (!SUBGRAPH_URL) return null;
  const live = (data?.listings ?? []).filter(isOpen);
  return (
    <section className={`${W} pt-14`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[30px] font-bold"><IconLink className="size-7 text-[#1F5B3A]" /> Listed on-chain</h2>
          <p className="text-ink/65">Live listings in the MineNet Marketplace contract on Base Sepolia, each backed by a lot passport.</p>
        </div>
        <Link href="/explorer" className="text-sm font-medium text-[#1F5B3A] hover:underline">Open the explorer →</Link>
      </div>
      <div className="mt-2"><SyncStatus error={error} /></div>
      <div className={`mt-5 overflow-x-auto ${card}`}>
        <table className="w-full text-[15px]">
          <TH cols={["Lot", "Quantity", "Grade", "Price", "Seller", "Expires"]} />
          <tbody>
            {isLoading && <EmptyRow cols={6}>Loading listings from the chain…</EmptyRow>}
            {!isLoading && !live.length && <EmptyRow cols={6}>No active on-chain listings right now.</EmptyRow>}
            {live.map((l) => (
              <tr key={l.id} className="border-b border-gray-100 last:border-0">
                <td className="px-5 py-3"><LotLink id={l.lot.id} mineral={l.lot.mineralName} /></td>
                <td className="px-5">{fmtGrams(l.lot.quantity)}</td>
                <td className="px-5">{fmtBps(l.lot.attestedGradeBps ?? l.lot.declaredGradeBps)}</td>
                <td className="px-5 font-medium">{fmtPrice(l)}</td>
                <td className="px-5"><Addr a={l.seller.id} /></td>
                <td className="px-5 text-ink/70">{fmtTime(l.expiresAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
