"use client";

import Link from "next/link";
import { useState } from "react";
import { IconPlus, IconShieldCheck, IconShieldQuestion } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { confirmAction } from "@/components/ui/Confirm";
import { ChainGate, EvidenceFiles, FilePicker, StorageNotice, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { useCompanyFinance, type FinCover } from "@/lib/chain/finance";
import { fmtTime, humanize, shortHex } from "@/lib/subgraph";
import type { Address } from "viem";

const tone: Record<string, BadgeTone> = { REQUESTED: "pending", BOUND: "success", DECLINED: "danger", CANCELLED: "neutral" };
const COVER_TYPES = ["Storage", "Transit", "Storage and transit"];

/** Insurance on lots (LotFinance): request cover from an insurer, withdraw a request; the insurer binds the policy on-chain. */
export default function InsurancePage() {
  return (
    <>
      <PageHeader title="Insurance" subtitle="Ask an insurer to cover a lot while it is stored or moving. The insurer binds the policy on-chain and it is recorded on the lot's passport." />
      <ChainGate what="manage insurance"><Insurance /></ChainGate>
    </>
  );
}

function Insurance() {
  const fin = useCompanyFinance();
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [adding, setAdding] = useState(false);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  if (fin.loading) return <p className="text-sm text-ink/60">Reading your cover on-chain…</p>;
  if (!fin.org) return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet is not part of a company on-chain yet.</p>;
  const close = () => (setAdding(false), setFiles([]));

  const withdraw = async (c: FinCover) => {
    if (!(await confirmAction({ title: `Withdraw cover request #${c.id}?`, message: "The insurer can no longer bind it.", confirmLabel: "Withdraw", tone: "danger" }))) return;
    await send("Withdraw cover request", { ...C.lotFinance, functionName: "closeCoverRequest", args: [BigInt(c.id)] }).catch(() => {});
  };

  return (
    <div className="space-y-5">
      <StorageNotice />
      <div className="flex justify-end"><PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!fin.lots.length || !fin.insurers.length}>Request cover</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconShieldCheck} tone="green" label="Covered now" value={fin.covers.filter((c) => c.status === "BOUND" && Number(c.coverUntil ?? 0) > now).length} delta="" note="lots" />
        <StatCard deltaDir="none" icon={IconShieldQuestion} tone="orange" label="Waiting for insurer" value={fin.covers.filter((c) => c.status === "REQUESTED").length} delta="" note="requests" />
        <StatCard deltaDir="none" icon={IconShieldCheck} tone="violet" label="Insurers" value={fin.insurers.length} delta="" note="on the network" />
      </div>
      <Card className="overflow-x-auto px-2 py-4">
        {fin.covers.length === 0 ? <Empty>{fin.lots.length ? "No cover requested yet." : "You need a registered lot to insure."}</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Cover", "Lot", "Insurer", "Request", "Policy", "Covered until", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {fin.covers.map((c) => (
                <tr key={c.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-medium">#{c.id}<span className="block text-xs font-normal text-ink/60">{fmtTime(c.createdAt)}</span></td>
                  <td className="px-3"><Link href={`/explorer/lot/${c.lot.id}`} className="underline">Lot #{c.lot.id}</Link> {humanize(c.lot.mineralName)}</td>
                  <td className="px-3 font-mono text-xs">{shortHex(c.insurer.id)}</td>
                  <td className="px-3"><EvidenceFiles anchor={c.requestHash} compact /></td>
                  <td className="px-3">{c.policyHash ? <EvidenceFiles anchor={c.policyHash} compact /> : "—"}</td>
                  <td className="px-3">{c.coverUntil ? fmtTime(c.coverUntil) : "—"}</td>
                  <td className="px-3"><StatusBadge tone={tone[c.status] ?? "neutral"}>{c.status === "BOUND" && Number(c.coverUntil ?? 0) <= now ? "Expired" : humanize(c.status)}</StatusBadge></td>
                  <td className="px-3 text-right">{c.status === "REQUESTED" && <button disabled={!!busy} onClick={() => void withdraw(c)} className="text-xs text-ink/60 underline">Withdraw</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {adding && (
        <Modal title="Request cover" subtitle="The details are pinned to IPFS for the insurer; the request is recorded on-chain." onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="cover-form">{busy ? "Waiting for wallet…" : "Sign & request"}</SubmitButton></>}>
          <form
            id="cover-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              void (async () => {
                const requestHash = await anchor("COVER_REQUEST", { files, data: { lot: v.lot, cover: v.cover, sumInsuredUsd: v.sum, from: v.from, to: v.to, route: v.route } });
                await send("Request cover", { ...C.lotFinance, functionName: "requestCover", args: [BigInt(v.lot), v.insurer as Address, requestHash] });
              })().then(close).catch(() => {});
            }}
          >
            <Field label="Lot" className="col-span-2"><Select name="lot" required defaultValue={fin.lots[0]?.id}>{fin.lots.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {humanize(l.mineralName)} · {humanize(l.status)}</option>)}</Select></Field>
            <Field label="Insurer" className="col-span-2"><Select name="insurer" required defaultValue={fin.insurers[0]?.id}>{fin.insurers.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}</Select></Field>
            <Field label="Cover"><Select name="cover" defaultValue={COVER_TYPES[2]}>{COVER_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
            <Field label="Sum insured (USD)"><input name="sum" type="number" min={1} required className={inputClass} /></Field>
            <Field label="From"><input name="from" type="date" required className={inputClass} /></Field>
            <Field label="To"><input name="to" type="date" required className={inputClass} /></Field>
            <Field label="Route or warehouse" className="col-span-2"><input name="route" placeholder="Rubaya → Kigali bonded warehouse" className={inputClass} /></Field>
            <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Cover request" label="Supporting documents (optional)" /></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
