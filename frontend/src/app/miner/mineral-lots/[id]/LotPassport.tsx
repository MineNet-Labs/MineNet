"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft, IconCash, IconFilePlus, IconSearch, IconShieldCheck, IconTag, IconTruck } from "@tabler/icons-react";
import { Empty } from "@/components/ui";
import { ChainGate, useMe } from "@/components/chain/ChainUI";
import { openForm } from "@/components/FormHost";
import { LotPassportBody } from "@/components/explorer/LotPassportBody";
import { LOT_QUERY, useSubgraph, type LotDetail } from "@/lib/subgraph";

/** One of the company's lots: the on-chain passport, with the actions its owner can sign. */
export function LotPassport() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).replace(/^#/, "");
  return (
    <>
      <Link href="/miner/mineral-lots" className="mb-4 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Mineral lots</Link>
      {/^\d+$/.test(id) ? <ChainGate what="work on this lot"><Passport id={id} /></ChainGate> : <Empty>“{id}” is not an on-chain lot number.</Empty>}
    </>
  );
}

function Passport({ id }: { id: string }) {
  const me = useMe();
  const { data, isLoading } = useSubgraph<{ lot: LotDetail | null }>(["lot", id], LOT_QUERY, { id }, { refetchMs: 15_000 });
  const lot = data?.lot;
  if (isLoading) return <p className="text-sm text-ink/60">Reading the lot passport…</p>;
  if (!lot) return <Empty>Lot #{id} is not on-chain (yet). New lots appear a few seconds after their transaction is mined.</Empty>;

  const self = me.address?.toLowerCase();
  const mine = self && (lot.owner.id.toLowerCase() === self || lot.custodian?.id.toLowerCase() === self);
  const free = !lot.escrowLocked && !lot.frozen;
  const actions = [
    { show: free && !lot.listings.some((l) => l.status === "ACTIVE"), label: "Sell on marketplace", icon: IconTag, run: () => openForm("sell", lot.id) },
    { show: true, label: "Add a document", icon: IconFilePlus, run: () => openForm("document", lot.id) },
    { show: lot.siteQc === "CLEARED", label: "Request inspection", icon: IconSearch, run: () => openForm("inspection", lot.id) },
    { show: free, label: "Borrow against it", icon: IconCash, run: () => openForm("financing", lot.id) },
    { show: true, label: "Insure it", icon: IconShieldCheck, run: () => openForm("insurance", lot.id) },
  ].filter((a) => a.show);

  return (
    <>
      {mine && (
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <button key={a.label} onClick={a.run} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium hover:border-[#1F5B3A]">
              <a.icon className="size-4 text-[#1F5B3A]" /> {a.label}
            </button>
          ))}
          <Link href="/miner/onchain" className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium hover:border-[#1F5B3A]"><IconTruck className="size-4 text-[#1F5B3A]" /> Ship it</Link>
        </div>
      )}
      <LotPassportBody lot={lot} />
    </>
  );
}
