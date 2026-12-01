"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconCircleCheck, IconClock, IconDownload, IconFileText, IconHistory, IconScale, IconSend, IconShare, IconSignature } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, toast } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { StatusBadge, contractTone, orderTone, payTone, ask } from "@/components/trade/common";
import { PromptModal } from "@/components/trade/forms";
import { downloadFile } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { ME_ORG, disputeContract, kgs, resolveDispute, sendForSignature, shareForReview, signContract, usd } from "@/lib/trade";
import { Split } from "@/components/Split";
import { SignatureBlock, SigningModal, TRADE_SIGNING } from "@/components/signature/Signature";

export function ContractDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const [modal, setModal] = useState<null | "dispute" | "resolve" | "sign">(null);
  const c = s.contracts.find((x) => x.id === id);
  if (!c) return <NotFound what="Contract" id={id} back="/trade/contracts" backLabel="B2B Contracts" />;
  const orders = s.orders.filter((o) => o.contractId === c.id);
  const pays = s.payments.filter((p) => orders.some((o) => o.id === p.orderId));
  const btn = "inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page";

  const sigs = s.signatureRecords.filter((r) => r.docId === c.id);
  // The canonical text that is hashed and signed: the agreed terms, not the history.
  const docText = [
    `${c.type.toUpperCase()} AGREEMENT ${c.id}`, "",
    `Seller: ${ME_ORG}`, `Buyer: ${c.counterparty}`, "",
    `Mineral: ${c.mineral}`, `Quantity: ${kgs(c.qtyKg)}`, `Total: ${usd(c.totalUsd)} (USD ${(c.totalUsd / c.qtyKg).toFixed(2)} / kg)`,
    `Payment terms: ${c.payment}`, `Delivery: ${c.incoterm}`, `Term ends: ${c.termEnds}`, "",
    "Governed by the laws of the Republic of Rwanda. Signed electronically; any change requires a written amendment signed by both parties.",
  ].join("\n");

  const pdf = () =>
    downloadFile(`${c.id}.txt`, [
      `${c.type.toUpperCase()} AGREEMENT ${c.id}`, "",
      `Seller: ${ME_ORG}`, `Buyer: ${c.counterparty}`, `Status: ${c.status}`, "",
      `Mineral: ${c.mineral}`, `Quantity: ${kgs(c.qtyKg)}`, `Total: ${usd(c.totalUsd)} (USD ${(c.totalUsd / c.qtyKg).toFixed(2)} / kg)`,
      `Payment terms: ${c.payment}`, `Delivery: ${c.incoterm}`, `Term ends: ${c.termEnds}`, "",
      `Signed by seller: ${c.signed.seller ? "Yes" : "No"}`, `Signed by buyer: ${c.signed.buyer ? "Yes" : "No"}`, "",
      ...(sigs.length ? ["ELECTRONIC SIGNATURES", ...sigs.map((r) => `  ${r.signer} (${r.title}, ${r.org}) · ${new Date(r.at).toLocaleString("en-GB")} · ${r.method}${r.stamped ? " + company stamp" : ""} · SHA-256 ${r.docHash} · verify at /verify/${r.code}`), ""] : []),
      "HISTORY", ...c.events.map((e) => `  ${e.date} · ${e.text} (${e.by})`), "",
      "Commercial records do not transfer ownership or custody.",
    ].join("\n"));

  const sign = (party: "seller" | "buyer") =>
    party === "seller"
      ? setModal("sign")
      : ask({ title: `Record ${c.counterparty}'s signature?`, message: "Use this when the counterparty's confirmation arrived outside MineNet. It is logged in the shared history.", confirmLabel: "Record signature" }, () => {
          signContract(c, party);
          toast(c.signed.seller ? `${c.id} is active: order created` : "Signature recorded");
        });

  return (
    <>
      <DetailHeader
        back="/trade/contracts"
        backLabel="B2B Contracts"
        title={`${c.id} · ${c.type}`}
        badge={<StatusBadge tone={contractTone[c.status]}>{c.status}</StatusBadge>}
        subtitle={`${ME_ORG} ↔ ${c.counterparty} · ${c.mineral} · ${kgs(c.qtyKg)}`}
        actions={
          <>
            <button className={btn} onClick={pdf}><IconDownload className="size-5" /> Download PDF</button>
            {c.status === "Draft" && <button className={btn} onClick={() => (shareForReview(c), toast(`Shared with ${c.counterparty} for review`))}><IconShare className="size-5" /> Share for review</button>}
            {(c.status === "Draft" || c.status === "In review") && <PrimaryButton icon={IconSend} onClick={() => ask({ title: "Send for signature?", message: "Terms are locked. Any later change is an amendment that resets signatures.", confirmLabel: "Send" }, () => (sendForSignature(c), toast("Sent for signature")))}>Send for signature</PrimaryButton>}
            {c.status === "Awaiting signatures" && !c.signed.buyer && <button className={btn} onClick={() => sign("buyer")}><IconSignature className="size-5" /> Record buyer signature</button>}
            {c.status === "Awaiting signatures" && !c.signed.seller && <PrimaryButton icon={IconSignature} onClick={() => sign("seller")}>Sign</PrimaryButton>}
            {(c.status === "Active" || c.status === "Partially fulfilled") && <button className={`${btn} text-danger`} onClick={() => setModal("dispute")}><IconAlertTriangle className="size-5" /> Raise dispute</button>}
            {c.status === "Disputed" && <PrimaryButton icon={IconScale} onClick={() => setModal("resolve")}>Resolve dispute</PrimaryButton>}
          </>
        }
      />

      {c.dispute && (
        <Card className="flex items-center gap-3 !bg-danger-soft px-5 py-4 text-sm text-danger"><IconAlertTriangle className="size-5 shrink-0" /> Open dispute: {c.dispute}</Card>
      )}

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconFileText}>Agreed terms</CardTitle>
            <div className="mt-4"><Facts cols={3} items={[["Quantity", kgs(c.qtyKg)], ["Price", `${usd(c.totalUsd / c.qtyKg)} / kg`], ["Total", usd(c.totalUsd)], ["Payment terms", c.payment], ["Delivery", c.incoterm], ["Term ends", c.termEnds], ...(c.offerId ? ([["From offer", <Link key="o" href={`/trade/offers/${c.offerId}`} className="text-[#1F5B3A] hover:underline">{c.offerId}</Link>]] as [string, React.ReactNode][]) : [])]} /></div>
          </Card>
          <Card className="p-5">
            <CardTitle>Orders and payments</CardTitle>
            {orders.length === 0 ? (
              <p className="mt-3 text-sm text-ink/60">The order is created automatically once both parties have signed.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100 text-sm">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/trade/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                      <span><b className="font-medium">{o.id}</b> · {o.fulfilledKg} / {kgs(o.qtyKg)} delivered</span>
                      <StatusBadge tone={orderTone[o.status]}>{o.status}</StatusBadge>
                    </Link>
                  </li>
                ))}
                {pays.map((p) => (
                  <li key={p.id}>
                    <Link href={`/trade/payments?q=${p.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                      <span><b className="font-medium">{p.id}</b> · {p.milestone} · {usd(p.amountUsd)} due {p.due}</span>
                      <StatusBadge tone={payTone[p.state]}>{p.state}</StatusBadge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconSignature}>Signatures</CardTitle>
            <ul className="mt-4 space-y-3 text-sm">
              {([["Seller", ME_ORG, c.signed.seller], ["Buyer", c.counterparty, c.signed.buyer]] as const).map(([role, who, ok]) => (
                <li key={role} className="flex items-center justify-between gap-3">
                  <span><span className="block text-ink/60">{role}</span><b className="font-medium">{who}</b></span>
                  {ok ? <span className="flex items-center gap-1 text-[#1F5B3A]"><IconCircleCheck className="size-4" /> Signed</span> : <span className="flex items-center gap-1 text-ink/60"><IconClock className="size-4" /> Not signed</span>}
                </li>
              ))}
            </ul>
          </Card>
          {sigs.length > 0 && (
            <Card className="space-y-3 p-5">
              <CardTitle icon={IconSignature}>Signatures</CardTitle>
              {sigs.map((r) => <SignatureBlock key={r.code} rec={r} />)}
            </Card>
          )}
          <Card className="p-5">
            <CardTitle icon={IconHistory}>Shared history</CardTitle>
            <ol className="mt-4 space-y-3 border-l-2 border-gray-100 pl-4 text-sm">
              {[...c.events].reverse().map((e, i) => (
                <li key={i} className="relative">
                  <i className={`absolute top-1.5 -left-[21px] size-2.5 rounded-full ${i === 0 ? "bg-accent" : "bg-gray-300"}`} />
                  <p>{e.text}</p>
                  <p className="text-xs text-ink/60">{e.date} · {e.by === ME_ORG ? "You" : e.by}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </Split>

      {modal === "sign" && (
        <SigningModal
          docType="B2B contract"
          docId={c.id}
          docTitle={`${c.id} · ${c.type}`}
          docText={docText}
          signer={TRADE_SIGNING.signer}
          org={TRADE_SIGNING.org}
          canStamp={TRADE_SIGNING.canStamp}
          onClose={() => setModal(null)}
          onSigned={() => {
            signContract(c, "seller");
            toast(c.signed.buyer ? `${c.id} is active: order created` : "Signed and sealed. Waiting for the buyer's signature");
          }}
        />
      )}
      {modal === "dispute" &&<PromptModal title={`Raise a dispute on ${c.id}`} subtitle="The order is held until the dispute is resolved. Evidence and resolution are tracked in the shared history." label="What is disputed" submit="Raise dispute" danger onSubmit={(v) => (disputeContract(c, v), toast("Dispute raised"))} onClose={() => setModal(null)} />}
      {modal === "resolve" && <PromptModal title={`Resolve dispute on ${c.id}`} subtitle={c.dispute} label="Resolution agreed" submit="Mark resolved" onSubmit={(v) => (resolveDispute(c, v), toast("Dispute resolved"))} onClose={() => setModal(null)} />}
    </>
  );
}
