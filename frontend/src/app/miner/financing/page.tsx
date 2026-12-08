"use client";

import Link from "next/link";
import { useState } from "react";
import { IconBuildingBank, IconCash, IconLock, IconPlus } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { ChainGate, FilePicker, StorageNotice, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { confirmAction } from "@/components/ui/Confirm";
import { C, USDC } from "@/lib/chain/contracts";
import { useCompanyFinance, type FinLoan } from "@/lib/chain/finance";
import { fmtTime, humanize, shortHex } from "@/lib/subgraph";
import { formatUnits, maxUint256, parseUnits, type Address } from "viem";

const tone: Record<string, BadgeTone> = { REQUESTED: "pending", ACTIVE: "info", REPAID: "success", SETTLED_FROM_SALE: "success", RELEASED: "success", DECLINED: "danger", CANCELLED: "neutral" };
const usdc = (v: string | bigint) => `USDC ${Number(formatUnits(BigInt(v), 6)).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/** Loans secured on lots (LotFinance): request from a financier, cancel, repay; the lien sits on the lot's passport. */
export default function FinancingPage() {
  return (
    <>
      <PageHeader title="Financing" subtitle="Borrow against your lots on-chain. The financier funds the loan and a lien is recorded on the lot's passport; escrow repays it automatically when the lot sells, or you repay in USDC." />
      <ChainGate what="manage financing"><Financing /></ChainGate>
    </>
  );
}

function Financing() {
  const fin = useCompanyFinance();
  const { send, read, busy, address } = useChain();
  const anchor = useAnchor();
  const [adding, setAdding] = useState(false);
  const [repaying, setRepaying] = useState<FinLoan | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  if (fin.loading) return <p className="text-sm text-ink/60">Reading your loans on-chain…</p>;
  if (!fin.org) return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet is not part of a company on-chain yet.</p>;

  const collateral = fin.lots.filter((l) => !l.frozen && !l.escrowLocked && !fin.loans.some((x) => x.lot.id === l.id && ["REQUESTED", "ACTIVE"].includes(x.status)));
  const active = fin.loans.filter((l) => l.status === "ACTIVE");
  const close = () => (setAdding(false), setFiles([]));

  const cancel = async (l: FinLoan) => {
    if (!(await confirmAction({ title: `Withdraw loan request #${l.id}?`, message: "The financier can no longer fund it.", confirmLabel: "Withdraw", tone: "danger" }))) return;
    await send("Withdraw loan request", { ...C.lotFinance, functionName: "cancelLoanRequest", args: [BigInt(l.id)] }).catch(() => {});
  };

  return (
    <div className="space-y-5">
      <StorageNotice />
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!collateral.length || !fin.financiers.length}>Request a loan</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconCash} tone="green" label="Outstanding" value={usdc(active.reduce((n, l) => n + BigInt(l.outstanding), BigInt(0)))} delta="" note={`${active.length} active loan(s)`} />
        <StatCard deltaDir="none" icon={IconLock} tone="orange" label="Lots under lien" value={active.length} delta="" note="released on repayment" />
        <StatCard deltaDir="none" icon={IconBuildingBank} tone="violet" label="Financiers" value={fin.financiers.length} delta="" note="on the network" />
      </div>
      <Card className="overflow-x-auto px-2 py-4">
        {fin.loans.length === 0 ? <Empty>{fin.lots.length ? "No loans yet." : "You need a registered lot to borrow against."}</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Loan", "Collateral", "Financier", "Borrowed", "Due", "Outstanding", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {fin.loans.map((l) => (
                <tr key={l.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-medium">#{l.id}<span className="block text-xs font-normal text-ink/60">{fmtTime(l.createdAt)}</span></td>
                  <td className="px-3"><Link href={`/explorer/lot/${l.lot.id}`} className="underline">Lot #{l.lot.id}</Link> {humanize(l.lot.mineralName)}</td>
                  <td className="px-3 font-mono text-xs">{shortHex(l.lender.id)}</td>
                  <td className="px-3">{usdc(l.principal)}<span className="block text-xs text-ink/60">{usdc(l.amountDue)} due · {Math.round(Number(l.term) / 86400)} days</span></td>
                  <td className="px-3">{l.dueDate ? fmtTime(l.dueDate) : "—"}</td>
                  <td className="px-3">{l.status === "ACTIVE" ? usdc(l.outstanding) : "—"}</td>
                  <td className="px-3"><StatusBadge tone={tone[l.status] ?? "neutral"}>{humanize(l.status)}</StatusBadge></td>
                  <td className="px-3 text-right">
                    {l.status === "REQUESTED" && <button disabled={!!busy} onClick={() => void cancel(l)} className="text-xs text-ink/60 underline">Withdraw</button>}
                    {l.status === "ACTIVE" && <button onClick={() => setRepaying(l)} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white">Repay</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {adding && (
        <Modal title="Request a loan" subtitle="Secured on one lot, in USDC. The financier sees your request on-chain and funds or declines it." onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="loan-form">{busy ? "Waiting for wallet…" : "Sign & request"}</SubmitButton></>}>
          <form
            id="loan-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              const principal = parseUnits(v.principal, 6), due = parseUnits(v.due, 6);
              if (due < principal) return toast("The amount due must be at least the amount borrowed", "error");
              const days = Number(v.term);
              if (days < 1 || days > 730) return toast("The term is 1 to 730 days", "error");
              void (async () => {
                const termsHash = await anchor("LOAN_TERMS", { files, data: { lot: v.lot, principal: v.principal, due: v.due, days } });
                await send("Request loan", { ...C.lotFinance, functionName: "requestLoan", args: [BigInt(v.lot), v.lender as Address, USDC.address, principal, due, days * 86400, termsHash] });
              })().then(close).catch(() => {});
            }}
          >
            <Field label="Collateral lot" className="col-span-2"><Select name="lot" required defaultValue={collateral[0]?.id}>{collateral.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {humanize(l.mineralName)} · {humanize(l.status)}</option>)}</Select></Field>
            <Field label="Financier" className="col-span-2"><Select name="lender" required defaultValue={fin.financiers[0]?.id}>{fin.financiers.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}</Select></Field>
            <Field label="Borrow (USDC)"><input name="principal" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
            <Field label="Repay in total (USDC)"><input name="due" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
            <Field label="Term (days)" className="col-span-2"><input name="term" type="number" min={1} max={730} required defaultValue={90} className={inputClass} /></Field>
            <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Loan agreement" label="Loan agreement" required /></div>
          </form>
        </Modal>
      )}

      {repaying && (
        <Modal title={`Repay loan #${repaying.id}`} subtitle={`Outstanding ${usdc(repaying.outstanding)}. First allow LotFinance to take the USDC, then repay; paying it all releases the lien.`} onClose={() => setRepaying(null)} footer={<><CancelButton onClick={() => setRepaying(null)} /><SubmitButton form="repay-form">{busy ? "Waiting for wallet…" : "Sign & repay"}</SubmitButton></>}>
          <form
            id="repay-form"
            className="grid gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              const amount = parseUnits(v.amount, 6);
              void (async () => {
                const allowed = await read<bigint>({ ...USDC, functionName: "allowance", args: [address as Address, C.lotFinance.address] });
                if (allowed < amount) await send("Allow USDC for repayment", { ...USDC, functionName: "approve", args: [C.lotFinance.address, maxUint256] });
                await send("Repay loan", { ...C.lotFinance, functionName: "repay", args: [BigInt(repaying.id), amount] });
              })().then(() => setRepaying(null)).catch(() => {});
            }}
          >
            <Field label="Amount (USDC)"><input name="amount" type="number" min="0.01" step="0.01" required defaultValue={formatUnits(BigInt(repaying.outstanding), 6)} className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </div>
  );
}
