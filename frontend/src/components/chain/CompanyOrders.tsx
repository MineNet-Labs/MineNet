"use client";

// A company's escrow orders, as buyer and as seller, with every step that
// applies to the connected wallet; plus the USDC it can withdraw from the
// Marketplace, EscrowManager and B2B contracts.

import Link from "next/link";
import { useState } from "react";
import { IconWallet } from "@tabler/icons-react";
import { Card, Empty, StatCard } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { OrderActions, OrderStatus, ORDER_FIELDS, type ChainOrder } from "./OrderActions";
import { useChain } from "./useChain";
import { C, USDC } from "@/lib/chain/contracts";
import { fmtGrams, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { useReadContracts } from "wagmi";
import { zeroAddress, type Address } from "viem";

export const COMPANY_ORDERS_QUERY = `query($org: String!) {
  bought: orders(first: 300, where: { buyer_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) { ${ORDER_FIELDS} }
  sold: orders(first: 300, where: { seller_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) { ${ORDER_FIELDS} }
}`;

/** Orders table for a company, buyer and seller side; `detailBase` links each order to its page. */
export function CompanyOrders({ org, detailBase }: { org: string; detailBase: string }) {
  const [tab, setTab] = useState("open");
  const { data, refetch } = useSubgraph<{ bought: ChainOrder[]; sold: ChainOrder[] }>(["company-orders", org], COMPANY_ORDERS_QUERY, { org }, { refetchMs: 15_000 });
  const rows = [...(data?.bought ?? []).map((o) => ({ o, side: "Bought" })), ...(data?.sold ?? []).map((o) => ({ o, side: "Sold" }))].sort((a, b) => Number(b.o.createdAt) - Number(a.o.createdAt));
  const open = (o: ChainOrder) => ["ACTIVE", "DISPUTED", "AWAITING_RETURN"].includes(o.status) || o.titlePending;
  const shown = rows.filter((r) => (tab === "open" ? open(r.o) : !open(r.o)));

  return (
    <Card className="pt-5">
      <div className="border-b border-gray-100 px-5"><Tabs value={tab} onChange={setTab} items={[{ key: "open", label: "In progress", count: rows.filter((r) => open(r.o)).length }, { key: "done", label: "Closed", count: rows.filter((r) => !open(r.o)).length }]} /></div>
      <div className="overflow-x-auto px-2 py-4">
        {!data ? <p className="px-3 text-sm text-ink/60">Reading orders…</p> : shown.length === 0 ? <Empty>No orders here.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Order", "Lot", "Value", "Counterparty", "Deliver by", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {shown.map(({ o, side }) => (
                <tr key={o.id} className="border-b border-gray-100 align-top last:border-0">
                  <td className="px-3 py-3 font-medium"><Link href={`${detailBase}/${o.id}`} className="hover:underline">#{o.id}</Link><span className="block text-xs font-normal text-ink/60">{side} · {fmtTime(o.createdAt)}</span></td>
                  <td className="px-3"><Link href={`/explorer/lot/${o.lot.id}`} className="underline">Lot #{o.lot.id}</Link> {humanize(o.lot.mineralName)}<span className="block text-xs text-ink/60">{fmtGrams(o.lot.quantity)}</span></td>
                  <td className="px-3">{fmtUsd6(o.amount)}</td>
                  <td className="px-3 font-mono text-xs">{shortHex(side === "Bought" ? o.seller.id : o.buyer.id)}</td>
                  <td className="px-3">{fmtTime(o.deliveryDeadline)}</td>
                  <td className="px-3"><OrderStatus o={o} /></td>
                  <td className="px-3"><OrderActions o={o} onDone={() => void refetch()} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}

const ALL_SOURCES = {
  market: { label: "Marketplace", c: C.market, note: "unused buy-request deposits and refunds" },
  escrow: { label: "Escrow", c: C.escrow, note: "sale proceeds and dispute refunds" },
  b2b: { label: "Supply agreements", c: C.b2b, note: "delivery payments, transport fees, refunds" },
  services: { label: "Service agreements", c: C.b2bServices, note: "service jobs paid and refunds" },
} as const;
export type WithdrawSource = keyof typeof ALL_SOURCES;

/** USDC the wallet can withdraw from each contract, with one-click withdrawal. */
export function Withdrawals({ me, from = ["market", "escrow", "b2b"] }: { me?: Address; from?: WithdrawSource[] }) {
  const { send, busy } = useChain();
  const SOURCES = from.map((k) => ALL_SOURCES[k]);
  const reads = useReadContracts({ contracts: SOURCES.map((s) => ({ ...s.c, functionName: "claimable", args: [USDC.address, me ?? zeroAddress] })), query: { enabled: Boolean(me), refetchInterval: 20_000 } });
  const amounts = SOURCES.map((_, i) => (reads.data?.[i]?.result as bigint | undefined) ?? BigInt(0));
  return (
    <div className={`grid grid-cols-1 gap-5 ${SOURCES.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {SOURCES.map((s, i) => (
        <div key={s.label} className="relative">
          <StatCard deltaDir="none" icon={IconWallet} tone={amounts[i] > BigInt(0) ? "green" : "gray"} label={`${s.label}: to withdraw`} value={fmtUsd6(amounts[i].toString())} delta="" note={s.note} />
          {amounts[i] > BigInt(0) && <button disabled={!!busy} onClick={() => void send(`Withdraw from ${s.label.toLowerCase()}`, { ...s.c, functionName: "withdraw", args: [USDC.address] }).then(() => reads.refetch()).catch(() => {})} className="absolute top-4 right-4 rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40">Withdraw</button>}
        </div>
      ))}
    </div>
  );
}
