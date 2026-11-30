"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrowsExchange, IconCheck, IconFileText, IconHistory, IconX } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, toast } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { CounterpartyCard, StatusBadge, offerTone, ask } from "@/components/trade/common";
import { CounterModal, PromptModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { ME_ORG, acceptOffer, kgs, rejectOffer, usd, withdrawOffer } from "@/lib/trade";
import { Split } from "@/components/Split";

export function OfferDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const s = useStore((x) => x);
  const [modal, setModal] = useState<null | "counter" | "reject">(null);
  const o = s.tradeOffers.find((x) => x.id === id);
  if (!o) return <NotFound what="Offer" id={id} back="/trade/offers" backLabel="Offers & Negotiations" />;
  const last = o.versions[o.versions.length - 1];
  const theirTurn = last.by === ME_ORG;
  const live = o.status === "Pending response" || o.status === "Countered";
  const btn = "inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page";

  return (
    <>
      <DetailHeader
        back="/trade/offers"
        backLabel="Offers & Negotiations"
        title={`${o.id} · ${o.mineral}`}
        badge={<StatusBadge tone={offerTone[o.status]}>{o.status}</StatusBadge>}
        subtitle={`${o.direction === "received" ? "Received from" : "Sent to"} ${o.counterparty} · version ${last.v} · expires ${o.expires}`}
        actions={
          live && !theirTurn ? (
            <>
              <button className={`${btn} text-danger`} onClick={() => setModal("reject")}><IconX className="size-5" /> Reject</button>
              <button className={btn} onClick={() => setModal("counter")}><IconArrowsExchange className="size-5" /> Counter</button>
              <PrimaryButton
                icon={IconCheck}
                onClick={() =>
                  ask({ title: `Accept version ${last.v}?`, message: `${kgs(o.qtyKg)} at ${usd(o.priceKg)} / kg (${usd(o.qtyKg * o.priceKg)}). This creates a contract draft for both parties to review and sign. It is not a signed contract.`, confirmLabel: "Accept and draft contract" }, () => {
                    const c = acceptOffer(o);
                    toast(`Accepted: contract draft ${c} created`);
                    router.push(`/trade/contracts/${c}`);
                  })
                }
              >
                Accept
              </PrimaryButton>
            </>
          ) : live ? (
            <button className={`${btn} text-danger`} onClick={() => ask({ title: `Withdraw ${o.id}?`, message: `${o.counterparty} can no longer accept it. The history is kept.`, confirmLabel: "Withdraw", tone: "danger" }, () => (withdrawOffer(o), toast(`${o.id} withdrawn`)))}><IconX className="size-5" /> Withdraw offer</button>
          ) : o.contractId ? (
            <Link href={`/trade/contracts/${o.contractId}`}><PrimaryButton icon={IconFileText}>Open contract {o.contractId}</PrimaryButton></Link>
          ) : undefined
        }
      />

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle>Current terms</CardTitle>
            <div className="mt-4"><Facts cols={3} items={[["Quantity", kgs(o.qtyKg)], ["Price", `${usd(o.priceKg)} / kg`], ["Total", usd(o.qtyKg * o.priceKg)], ["Counterparty", o.counterparty], ["Expires", o.expires], ["Waiting on", live ? (theirTurn ? o.counterparty : "You") : "—"]]} /></div>
            {live && theirTurn && <p className="mt-4 rounded-xl bg-page px-4 py-3 text-sm text-ink/70">Your latest terms were sent. {o.counterparty} can accept, counter or reject them.</p>}
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconHistory}>Revision history</CardTitle>
            <ol className="mt-4 space-y-4 border-l-2 border-gray-100 pl-5">
              {[...o.versions].reverse().map((v, i, arr) => {
                const prev = arr[i + 1];
                return (
                  <li key={v.v} className="relative">
                    <i className={`absolute top-1.5 -left-[27px] size-3 rounded-full ${i === 0 ? "bg-accent" : "bg-gray-300"}`} />
                    <p className="text-sm font-medium">Version {v.v} · {v.by === ME_ORG ? "You" : v.by}</p>
                    <p className="text-sm">{kgs(v.qtyKg)} at {usd(v.priceKg)} / kg = {usd(v.qtyKg * v.priceKg)}{prev && prev.priceKg !== v.priceKg && <span className={`ml-2 text-xs ${v.priceKg > prev.priceKg ? "text-[#1F5B3A]" : "text-accent"}`}>{v.priceKg > prev.priceKg ? "+" : ""}{usd(v.priceKg - prev.priceKg).replace("$-", "-$")} / kg</span>}</p>
                    {v.note && <p className="text-xs text-ink/60">“{v.note}”</p>}
                    <p className="text-xs text-ink/50">{v.date}</p>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
        <div className="min-w-0 space-y-5">
        <Card className="p-5">
          <CardTitle>Linked records</CardTitle>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {o.requestId && <li className="py-3"><span className="text-ink/60">Buyer request</span><Link href={`/trade/requests/${o.requestId}`} className="block font-medium hover:text-[#1F5B3A] hover:underline">{o.requestId}</Link></li>}
            {o.listingId && <li className="py-3"><span className="text-ink/60">Listing</span><Link href={`/trade/listings/${o.listingId}`} className="block font-medium hover:text-[#1F5B3A] hover:underline">{o.listingId}</Link></li>}
            {o.contractId && <li className="py-3"><span className="text-ink/60">Contract</span><Link href={`/trade/contracts/${o.contractId}`} className="block font-medium hover:text-[#1F5B3A] hover:underline">{o.contractId}</Link></li>}
            {!o.requestId && !o.listingId && !o.contractId && <li className="py-3 text-ink/60">Direct offer: no request or listing linked.</li>}
          </ul>
          <p className="mt-3 text-xs text-ink/60">Submitted terms can only change through a new revision.</p>
        </Card>
        <CounterpartyCard name={o.counterparty} />
        </div>
      </Split>

      {modal === "counter" && <CounterModal offer={o} onClose={() => setModal(null)} />}
      {modal === "reject" && <PromptModal title={`Reject ${o.id}`} label="Reason (shared with the counterparty)" submit="Reject offer" danger onSubmit={(v) => (rejectOffer(o, v), toast(`${o.id} rejected`))} onClose={() => setModal(null)} />}
    </>
  );
}
