"use client";

// The provider side of LotFinance: insurers bind or decline lot cover
// requests (bindCover / closeCoverRequest); financiers fund or decline loan
// requests (fundLoan, paying the principal on-chain if chosen) and release
// liens repaid off-chain (releaseLien). The contract checks the named provider.

import Link from "next/link";
import { useState } from "react";
import { CancelButton, Card, Empty, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { EvidenceFiles, FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, USDC } from "@/lib/chain/contracts";
import { fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import type { Address } from "viem";

type Cover = { id: string; lot: { id: string; mineralName: string | null }; holder: { id: string }; requestHash: string; policyHash: string | null; coverUntil: string | null; status: string; createdAt: string };
type Loan = { id: string; lot: { id: string; mineralName: string | null }; borrower: { id: string }; token: string; principal: string; amountDue: string; outstanding: string; term: string; dueDate: string | null; status: string; createdAt: string };

const tone = (s: string) => (s === "REQUESTED" ? "pending" : s === "BOUND" || s === "ACTIVE" ? "success" : s === "DECLINED" || s === "DEFAULTED" ? "danger" : "info");
const btnCls = (muted = false) => (muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40");

/** Cover requests and policies for the insurer's company; `statuses` picks which. */
export function CoverDesk({ org, statuses, empty }: { org: string; statuses: string[]; empty: string }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [binding, setBinding] = useState<Cover | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [now] = useState(() => Date.now());
  const { data, refetch } = useSubgraph<{ covers: Cover[] }>(
    ["insurer-covers", org, statuses.join()],
    `query($org: String!, $st: [String!]!) { covers(first: 300, where: { insurer_: { organization: $org }, status_in: $st }, orderBy: createdAt, orderDirection: desc) { id lot { id mineralName } holder { id } requestHash policyHash coverUntil status createdAt } }`,
    { org, st: statuses },
    { refetchMs: 20_000 },
  );
  const rows = data?.covers ?? [];
  const minDate = new Date(now + 86_400_000).toISOString().slice(0, 10);
  const maxDate = new Date(now + 399 * 86_400_000).toISOString().slice(0, 10);
  return (
    <Card className="overflow-x-auto px-2 py-4">
      {!data ? <p className="px-3 text-sm text-ink/60">Reading covers…</p> : rows.length === 0 ? <Empty>{empty}</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Cover", "Lot", "Holder", "Request", "Cover until", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-gray-100 align-top last:border-0">
                <td className="px-3 py-3 font-medium">#{c.id}<span className="block text-xs font-normal text-ink/60">{fmtTime(c.createdAt)}</span></td>
                <td className="px-3"><Link href={`/explorer/lot/${c.lot.id}`} className="underline">Lot #{c.lot.id}</Link> {humanize(c.lot.mineralName)}</td>
                <td className="px-3 font-mono text-xs">{shortHex(c.holder.id)}</td>
                <td className="px-3"><EvidenceFiles anchor={c.requestHash} compact />{c.policyHash && <span className="mt-1 block"><EvidenceFiles anchor={c.policyHash} compact /></span>}</td>
                <td className="px-3">{c.coverUntil ? fmtTime(c.coverUntil) : "—"}</td>
                <td className="px-3"><StatusBadge tone={tone(c.status)}>{humanize(c.status)}</StatusBadge></td>
                <td className="px-3">
                  {c.status === "REQUESTED" && (
                    <span className="flex flex-wrap justify-end gap-2">
                      <button disabled={!!busy} onClick={() => setBinding(c)} className={btnCls()}>Bind cover</button>
                      <button disabled={!!busy} onClick={() => void send("Decline cover", { ...C.lotFinance, functionName: "closeCoverRequest", args: [BigInt(c.id)] }).then(() => refetch()).catch(() => {})} className={btnCls(true)}>Decline</button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {binding && (
        <Modal title={`Bind cover #${binding.id} · lot #${binding.lot.id}`} subtitle="The policy document is anchored and an Insured entry goes on the lot passport. Cover can run at most 400 days." onClose={() => setBinding(null)} footer={<><CancelButton onClick={() => setBinding(null)} /><SubmitButton form="bind-form">{busy ? "Waiting for wallet…" : "Sign policy"}</SubmitButton></>}>
          <form id="bind-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            if (!files.length && !v.terms) return toast("Attach the policy or write its terms", "error");
            void (async () => {
              const policyHash = await anchor("INSURANCE_POLICY", { files, data: { cover: binding.id, lot: binding.lot.id, terms: v.terms, premium: v.premium } });
              const until = BigInt(Math.floor(new Date(`${v.until}T23:59:59Z`).getTime() / 1000));
              await send("Bind cover", { ...C.lotFinance, functionName: "bindCover", args: [BigInt(binding.id), policyHash, until] });
            })().then(() => (setBinding(null), setFiles([]), void refetch())).catch(() => {});
          }}>
            <Field label="Cover until"><input name="until" type="date" required min={minDate} max={maxDate} className={inputClass} /></Field>
            <Field label="Premium (optional, kept in the policy record)"><input name="premium" className={inputClass} placeholder="1.2% of declared value" /></Field>
            <Field label="Terms summary"><textarea name="terms" rows={3} className={`${inputClass} h-auto py-3`} /></Field>
            <FilePicker value={files} onChange={setFiles} docType="Insurance policy" label="Policy document" />
          </form>
        </Modal>
      )}
    </Card>
  );
}

/** Loan requests and active loans for the financier's company. */
export function LoanDesk({ org, me, statuses, empty }: { org: string; me: Address; statuses: string[]; empty: string }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [act, setAct] = useState<{ l: Loan; kind: "fund" | "release" } | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const { data, refetch } = useSubgraph<{ loans: Loan[] }>(
    ["lender-loans", org, statuses.join()],
    `query($org: String!, $st: [String!]!) { loans(first: 300, where: { lender_: { organization: $org }, status_in: $st }, orderBy: createdAt, orderDirection: desc) { id lot { id mineralName } borrower { id } token principal amountDue outstanding term dueDate status createdAt } }`,
    { org, st: statuses },
    { refetchMs: 20_000 },
  );
  const rows = data?.loans ?? [];
  return (
    <Card className="overflow-x-auto px-2 py-4">
      {!data ? <p className="px-3 text-sm text-ink/60">Reading loans…</p> : rows.length === 0 ? <Empty>{empty}</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Loan", "Lot", "Borrower", "Principal", "Due", "Outstanding", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                <td className="px-3 py-3 font-medium">#{l.id}<span className="block text-xs font-normal text-ink/60">{fmtTime(l.createdAt)}</span></td>
                <td className="px-3"><Link href={`/explorer/lot/${l.lot.id}`} className="underline">Lot #{l.lot.id}</Link> {humanize(l.lot.mineralName)}</td>
                <td className="px-3 font-mono text-xs">{shortHex(l.borrower.id)}</td>
                <td className="px-3">{fmtUsd6(l.principal)}<span className="block text-xs text-ink/60">{fmtUsd6(l.amountDue)} due</span></td>
                <td className="px-3">{l.dueDate ? fmtTime(l.dueDate) : `${Math.round(Number(l.term) / 86400)} days term`}</td>
                <td className="px-3">{fmtUsd6(l.outstanding)}</td>
                <td className="px-3"><StatusBadge tone={tone(l.status)}>{humanize(l.status)}</StatusBadge></td>
                <td className="px-3">
                  <span className="flex flex-wrap justify-end gap-2">
                    {l.status === "REQUESTED" && <button disabled={!!busy} onClick={() => setAct({ l, kind: "fund" })} className={btnCls()}>Fund</button>}
                    {l.status === "REQUESTED" && <button disabled={!!busy} onClick={() => void send("Decline loan", { ...C.lotFinance, functionName: "declineLoan", args: [BigInt(l.id)] }).then(() => refetch()).catch(() => {})} className={btnCls(true)}>Decline</button>}
                    {l.status === "ACTIVE" && <button disabled={!!busy} onClick={() => setAct({ l, kind: "release" })} className={btnCls(true)}>Release lien</button>}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {act && (
        <Modal
          title={act.kind === "fund" ? `Fund loan #${act.l.id}` : `Release lien · loan #${act.l.id}`}
          subtitle={act.kind === "fund" ? `A lien on lot #${act.l.lot.id} goes on its passport. Pay ${fmtUsd6(act.l.principal)} on-chain now, or record that you paid it by bank transfer.` : "Use when the loan was repaid off-chain, restructured or forgiven. The lot is free to sell once released."}
          onClose={() => setAct(null)}
          footer={<><CancelButton onClick={() => setAct(null)} /><SubmitButton form="loan-act">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}
        >
          <form id="loan-act" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            const loanId = BigInt(act.l.id);
            void (async () => {
              if (act.kind === "fund") {
                const onChain = v.pay === "chain";
                if (onChain) {
                  const token = { ...USDC, address: act.l.token as Address };
                  const principal = BigInt(act.l.principal);
                  const bal = await read<bigint>({ ...token, functionName: "balanceOf", args: [me] });
                  if (bal < principal) { toast(`You need ${fmtUsd6(principal.toString())} to pay on-chain`, "error"); throw new Error("balance"); }
                  const allowed = await read<bigint>({ ...token, functionName: "allowance", args: [me, C.lotFinance.address] });
                  if (allowed < principal) await send("Approve principal", { ...token, functionName: "approve", args: [C.lotFinance.address, principal] });
                }
                await send("Fund loan", { ...C.lotFinance, functionName: "fundLoan", args: [loanId, onChain] });
              } else {
                const proofHash = await anchor("LIEN_RELEASE", { files, data: { loan: act.l.id, note: v.note } });
                await send("Release lien", { ...C.lotFinance, functionName: "releaseLien", args: [loanId, proofHash] });
              }
            })().then(() => (setAct(null), setFiles([]), void refetch())).catch(() => {});
          }}>
            {act.kind === "fund" ? (
              <Field label="Pay the principal"><Select name="pay" defaultValue="chain"><option value="chain">On-chain now, from my wallet</option><option value="bank">Already paid by bank transfer</option></Select></Field>
            ) : (
              <>
                <Field label="Why"><textarea name="note" rows={2} required className={`${inputClass} h-auto py-3`} placeholder="Repaid by bank transfer, reference …" /></Field>
                <FilePicker value={files} onChange={setFiles} docType="Release proof" label="Bank receipt or agreement" />
              </>
            )}
          </form>
        </Modal>
      )}
    </Card>
  );
}
