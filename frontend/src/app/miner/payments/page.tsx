"use client";

import Link from "next/link";
import { useState } from "react";
import { IconArrowDownLeft, IconArrowUpRight, IconPlus, IconReceipt } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { EvidenceFiles, FilePicker, type PickedFile } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { C, short32 } from "@/lib/chain/contracts";
import { PAYMENT_CATEGORIES, PAYMENT_METHODS, WAGE_CURRENCY, workerLabel, type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime, fmtUsd6, humanize, useSubgraph } from "@/lib/subgraph";
import { isAddress, zeroAddress, zeroHash } from "viem";

type Sale = { id: string; lot: { id: string; mineralName: string | null }; buyer: { id: string }; amount: string; usdValue: string; status: string; sellerAmount: string | null; createdAt: string; deliveredAt: string | null };
const saleTone: Record<string, BadgeTone> = { ACTIVE: "pending", DISPUTED: "danger", SETTLED: "success", REFUNDED: "neutral" };
const payTone: Record<string, BadgeTone> = { CONFIRMED: "success", PENDING_ACK: "pending", ACKNOWLEDGED: "success", DISPUTED: "danger" };
/** Methods recorded with recordPayment (stablecoin payments go through payroll or payStablecoin). */
const OFFCHAIN_METHODS = PAYMENT_METHODS.map((m, i) => [i, m] as const).filter(([, m]) => m !== "Stablecoin");

/** Money in (lot sales held and released by escrow) and money out (payments recorded on-chain by the company). */
export default function PaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" subtitle="Sale proceeds from escrow, and the salaries and supplier payments your company records on-chain. Cash payments wait for the payee to acknowledge them from their wallet." />
      <HrGate what="see payments">{(hr) => <Payments hr={hr} />}</HrGate>
    </>
  );
}

function Payments({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [tab, setTab] = useState("in");
  const [adding, setAdding] = useState(false);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const { data } = useSubgraph<{ orders: Sale[] }>(
    ["company-sales", hr.org],
    `query($org: String!) {
      orders(first: 300, where: { seller_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) { id lot { id mineralName } buyer { id } amount usdValue status sellerAmount createdAt deliveredAt }
    }`,
    { org: hr.org ?? "" },
    { enabled: Boolean(hr.org), refetchMs: 20_000 },
  );
  const sales = data?.orders ?? [];
  const out = hr.payments;
  const received = sales.filter((s) => s.status === "SETTLED").reduce((n, s) => n + BigInt(s.sellerAmount ?? 0), BigInt(0));
  const held = sales.filter((s) => s.status === "ACTIVE" || s.status === "DISPUTED").reduce((n, s) => n + BigInt(s.usdValue), BigInt(0));
  const close = () => (setAdding(false), setFiles([]));

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setAdding(true)}>Record payment</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconArrowDownLeft} tone="green" label="Received from sales" value={fmtUsd6(received.toString())} delta="" note="released by escrow" />
        <StatCard deltaDir="none" icon={IconReceipt} tone="orange" label="Held in escrow" value={fmtUsd6(held.toString())} delta="" note="until delivery" />
        <StatCard deltaDir="none" icon={IconArrowUpRight} tone="violet" label="Payments recorded" value={out.length} delta="" note="salaries & suppliers" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={[{ key: "in", label: "Received", count: sales.length }, { key: "out", label: "Paid out", count: out.length }]} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {tab === "in" ? (
            sales.length === 0 ? <Empty>No sales yet. Buyers pay into escrow when they buy a listed lot.</Empty> : (
              <table className="w-full text-left text-sm">
                <thead className="bg-head"><tr>{["Order", "Lot", "Buyer", "Value", "To you", "Status", "Opened"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {sales.map((s) => (
                    <tr key={s.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium">#{s.id}</td>
                      <td className="px-3"><Link href={`/explorer/lot/${s.lot.id}`} className="underline">#{s.lot.id}</Link> {s.lot.mineralName ?? ""}</td>
                      <td className="px-3 font-mono text-xs">{s.buyer.id.slice(0, 6)}…{s.buyer.id.slice(-4)}</td>
                      <td className="px-3">{fmtUsd6(s.usdValue)}</td>
                      <td className="px-3">{s.sellerAmount ? fmtUsd6(s.sellerAmount) : "—"}</td>
                      <td className="px-3"><StatusBadge tone={saleTone[s.status] ?? "neutral"}>{humanize(s.status)}</StatusBadge></td>
                      <td className="px-3">{fmtTime(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : out.length === 0 ? <Empty>No payments recorded on-chain yet.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Payment", "Payee", "Category", "Method", "Amount", "Status", "Receipt", "Recorded"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {out.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">#{p.id}{p.cashRisk && <span className="block text-xs text-danger">large cash payment</span>}</td>
                    <td className="px-3">{workerLabel(p.payeeId)}</td>
                    <td className="px-3">{humanize(p.category)}</td>
                    <td className="px-3">{humanize(p.method)}</td>
                    <td className="px-3">{p.currency} {Number(p.amount).toLocaleString("en-US")}</td>
                    <td className="px-3"><StatusBadge tone={payTone[p.status] ?? "neutral"}>{humanize(p.status)}</StatusBadge></td>
                    <td className="px-3">{p.receiptHash && p.receiptHash !== zeroHash ? <EvidenceFiles anchor={p.receiptHash} compact /> : "—"}</td>
                    <td className="px-3">{fmtTime(p.recordedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {adding && (
        <Modal title="Record a payment" subtitle={`A salary or supplier payment made off-chain (mobile money, bank, cash), in ${WAGE_CURRENCY}. Your wallet signs the record.`} onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="pay-form">{busy ? "Waiting for wallet…" : "Sign & record"}</SubmitButton></>}>
          <form
            id="pay-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              const worker = hr.workers.find((w) => w.id === v.payee);
              const payeeId = worker ? worker.id : short32((v.payeeCode || "").trim());
              const wallet = worker ? worker.wallet : v.payeeWallet || zeroAddress;
              if (!worker && !v.payeeCode) return toast("Choose a worker or enter a payee code", "error");
              if (!worker && v.payeeWallet && !isAddress(v.payeeWallet)) return toast("The payee wallet is not a valid address", "error");
              void (async () => {
                const receiptHash = files.length ? await anchor("PAYMENT_RECEIPT", { files, data: { reference: v.ref } }) : zeroHash;
                await send("Record payment", {
                  ...C.workforce,
                  functionName: "recordPayment",
                  args: [{ payeeId, payeeWallet: wallet, category: Number(v.category), method: Number(v.method), currency: short32(WAGE_CURRENCY), amount: BigInt(v.amount), paymentRef: short32((v.ref || "").slice(0, 31)), receiptHash }],
                });
              })().then(close).catch(() => {});
            }}
          >
            <Field label="Paid to" className="col-span-2">
              <Select name="payee" defaultValue="">
                <option value="">Someone else (supplier, contractor)</option>
                {hr.workers.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{workerLabel(w.id)} (worker)</option>)}
              </Select>
            </Field>
            <Field label="Payee code (if not a worker)"><input name="payeeCode" placeholder="SUP-ACME" className={inputClass} /></Field>
            <Field label="Payee wallet (optional)"><input name="payeeWallet" placeholder="0x…" className={inputClass} /></Field>
            <Field label="Category"><Select name="category" defaultValue="0">{PAYMENT_CATEGORIES.map((c, i) => <option key={c} value={String(i)}>{c}</option>)}</Select></Field>
            <Field label="Method"><Select name="method" defaultValue="0">{OFFCHAIN_METHODS.map(([i, m]) => <option key={m} value={String(i)}>{m}</option>)}</Select></Field>
            <Field label={`Amount (${WAGE_CURRENCY})`}><input name="amount" type="number" min={1} required className={inputClass} /></Field>
            <Field label="Reference"><input name="ref" maxLength={31} placeholder="MoMo transaction id" className={inputClass} /></Field>
            <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Receipt" label="Receipt (optional)" /></div>
          </form>
        </Modal>
      )}
    </>
  );
}
