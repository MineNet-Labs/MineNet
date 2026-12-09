"use client";

// Service agreements on-chain (B2BServices): haulage, storage, toll
// processing/refining, assays, audits, customs clearing and claimed services.
// The client funds each job into escrow, the provider bills it (units verified
// on-chain from shipments or lots where the kind allows), the client accepts
// or disputes, and an unanswered claim is released after the review period.

import { useState } from "react";
import { IconFileCertificate, IconPlus, IconSignature, IconWallet } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { EvidenceFiles, FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, USDC, daysFromNow, usd6 } from "@/lib/chain/contracts";
import { fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { isAddress, zeroAddress, zeroHash, type Address } from "viem";
import { useReadContract } from "wagmi";

export const SERVICE_KINDS = ["HAULAGE", "STORAGE", "TOLL_PROCESSING", "TOLL_REFINING", "INSPECTION_ASSAY", "AUDIT", "CUSTOMS_CLEARING", "EQUIPMENT_RENTAL", "MAINTENANCE", "SECURITY", "CONSULTING", "LABOUR", "OTHER"] as const;
const WEIGHT = new Set(["HAULAGE", "STORAGE", "TOLL_PROCESSING", "TOLL_REFINING"]);
const COUNTED = new Set(["INSPECTION_ASSAY", "AUDIT", "CUSTOMS_CLEARING"]);
const unitOf = (k: string) => (WEIGHT.has(k) ? "kg" : COUNTED.has(k) ? "lot" : "unit");
const refHint = (k: string) => (k === "HAULAGE" ? "Shipment ids you carried, comma separated" : k === "STORAGE" ? "Lot ids stored" : "Lot ids, comma separated");

type Job = { id: string; index: string; status: string; funded: string | null; units: string | null; amount: string | null; paid: string | null; evidenceHash: string | null };
type Agreement = {
  id: string; proposerOrg: { id: string }; counterpartyOrg: { id: string }; kind: string; provider: string; ratePerUnit: string; maxUnitsPerJob: string; totalJobs: number; jobInterval: string;
  termsHash: string; version: number; proposerSigned: boolean; counterpartySigned: boolean; status: string; firstDueAt: string | null; terminationRequested: boolean; terminationRequestedBy: string | null;
  accepted: number; missed: number; unitsBilled: string; jobs: Job[]; createdAt: string;
};
const FIELDS = `id proposerOrg { id } counterpartyOrg { id } kind provider ratePerUnit maxUnitsPerJob totalJobs jobInterval termsHash version proposerSigned counterpartySigned status firstDueAt
  terminationRequested terminationRequestedBy accepted missed unitsBilled jobs(first: 400, orderBy: index) { id index status funded units amount paid evidenceHash } createdAt`;
const tone: Record<string, BadgeTone> = { PROPOSED: "pending", ACTIVE: "success", COMPLETED: "info" };
const DAY = 86_400;
type Ask = { title: string; note: string; label: string; run: (h: `0x${string}`) => Promise<unknown> };

/** A company's service agreements, optionally limited to some kinds (e.g. haulage for a transporter). */
export function ServiceAgreements({ org, me, kinds, defaultKind = "HAULAGE" }: { org: string; me: Address; kinds?: readonly string[]; defaultKind?: string }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [tab, setTab] = useState("open");
  const [proposing, setProposing] = useState(false);
  const [claiming, setClaiming] = useState<{ a: Agreement; index: number } | null>(null);
  const [asking, setAsking] = useState<Ask | null>(null);
  const { data, refetch } = useSubgraph<{ a: Agreement[]; b: Agreement[] }>(
    ["service-agreements", org],
    `query($org: String!) {
      a: serviceAgreements(first: 200, where: { proposerOrg: $org }, orderBy: createdAt, orderDirection: desc) { ${FIELDS} }
      b: serviceAgreements(first: 200, where: { counterpartyOrg: $org }, orderBy: createdAt, orderDirection: desc) { ${FIELDS} }
    }`,
    { org },
    { refetchMs: 20_000 },
  );
  const claimable = useReadContract({ ...C.b2bServices, functionName: "claimable", args: [USDC.address, me] });
  const owed = (claimable.data as bigint | undefined) ?? BigInt(0);
  const all = [...(data?.a ?? []), ...(data?.b ?? [])].filter((a) => !kinds || kinds.includes(a.kind)).sort((x, y) => Number(y.createdAt) - Number(x.createdAt));
  const isOpen = (a: Agreement) => a.status === "PROPOSED" || a.status === "ACTIVE";
  const done = () => void refetch();
  const call = (label: string, functionName: string, args: unknown[]) => send(label, { ...C.b2bServices, functionName, args } as Parameters<typeof send>[1]);

  const fund = async (a: Agreement, index: number) => {
    const budget = await read<bigint>({ ...C.b2bServices, functionName: "budgetOf", args: [BigInt(a.id)] });
    const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [me, C.b2bServices.address] });
    if (allowance < budget) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.b2bServices.address, budget] });
    await call(`Fund job ${index + 1}`, "fundJob", [BigInt(a.id), BigInt(index)]);
    done();
  };

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        {owed > BigInt(0) && <button disabled={!!busy} onClick={() => void call("Withdraw payments", "withdraw", [USDC.address]).then(() => claimable.refetch()).catch(() => {})} className="inline-flex items-center gap-2 rounded-full border border-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-[#1F5B3A]"><IconWallet className="size-4" /> Withdraw {fmtUsd6(owed.toString())}</button>}
        <PrimaryButton icon={IconPlus} onClick={() => setProposing(true)}>Propose a service agreement</PrimaryButton>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconFileCertificate} tone="green" label="Active" value={all.filter((a) => a.status === "ACTIVE").length} delta="" note="service agreements" />
        <StatCard deltaDir="none" icon={IconSignature} tone="orange" label="Awaiting signature" value={all.filter((a) => a.status === "PROPOSED").length} delta="" note="proposals" />
        <StatCard deltaDir="none" icon={IconWallet} tone="violet" label="To withdraw" value={fmtUsd6(owed.toString())} delta="" note="paid out of escrow" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs value={tab} onChange={setTab} items={[{ key: "open", label: "Open", count: all.filter(isOpen).length }, { key: "closed", label: "Closed", count: all.filter((a) => !isOpen(a)).length }]} /></div>
        <div className="grid gap-4 p-5">
          {!data ? <p className="text-sm text-ink/60">Reading agreements…</p> : all.filter((a) => (tab === "open" ? isOpen(a) : !isOpen(a))).length === 0 ? <Empty>No service agreements here.</Empty> : all.filter((a) => (tab === "open" ? isOpen(a) : !isOpen(a))).map((a) => {
            const side = a.proposerOrg.id === org ? "PROPOSER" : "COUNTERPARTY";
            const provider = a.provider === side;
            const iSigned = side === "PROPOSER" ? a.proposerSigned : a.counterpartySigned;
            const jobs = Array.from({ length: a.totalJobs }, (_, i) => a.jobs.find((j) => Number(j.index) === i) ?? { id: `${a.id}-${i}`, index: String(i), status: "SCHEDULED", funded: null, units: null, amount: null, paid: null, evidenceHash: null });
            const unit = unitOf(a.kind);
            const btn = (key: string, label: string, run: () => void, muted = false) => <button key={key} disabled={!!busy} onClick={run} className={muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{label}</button>;
            return (
              <div key={a.id} className="rounded-2xl border border-gray-100 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{humanize(a.kind)} · agreement #{a.id} · v{a.version} <StatusBadge tone={tone[a.status] ?? "neutral"}>{humanize(a.status)}</StatusBadge></p>
                    <p className="mt-1 text-ink/70">You {provider ? "provide" : "buy"} the service · {fmtUsd6(a.ratePerUnit)} per {unit} · up to {WEIGHT.has(a.kind) ? `${Number(a.maxUnitsPerJob) / 1000} kg` : a.maxUnitsPerJob} per job · {a.totalJobs} jobs every {Number(a.jobInterval) / DAY} days · with org {shortHex(side === "PROPOSER" ? a.counterpartyOrg.id : a.proposerOrg.id)}</p>
                    <p className="text-xs text-ink/60">{a.accepted} accepted · {a.missed} missed{a.firstDueAt ? ` · first due ${fmtTime(a.firstDueAt)}` : ""}</p>
                  </div>
                  <EvidenceFiles anchor={a.termsHash} compact />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {a.status === "PROPOSED" && !iSigned && btn("sign", `Sign v${a.version}`, () => void call("Sign agreement", "sign", [BigInt(a.id), a.version]).then(done).catch(() => {}))}
                  {a.status === "PROPOSED" && btn("decline", side === "PROPOSER" ? "Withdraw" : "Decline", () => setAsking({ title: `Decline agreement #${a.id}`, note: "The proposal closes for good.", label: "Decline", run: (h) => call("Decline agreement", "decline", [BigInt(a.id), h]) }), true)}
                  {a.status === "ACTIVE" && jobs.flatMap((j) => {
                    const i = Number(j.index);
                    const n = i + 1;
                    if (!provider && j.status === "SCHEDULED") return [btn(`f${i}`, `Fund job ${n}`, () => void fund(a, i).catch(() => {}))];
                    if (provider && (j.status === "FUNDED" || j.status === "SCHEDULED")) return [btn(`c${i}`, `Bill job ${n}`, () => setClaiming({ a, index: i }), j.status === "SCHEDULED")];
                    if (j.status === "CLAIMED") return provider
                      ? [btn(`r${i}`, `Release job ${n} after review`, () => void call("Release after review", "releaseAfterReview", [BigInt(a.id), BigInt(i)]).then(done).catch(() => {}), true)]
                      : [btn(`a${i}`, `Accept job ${n}${j.amount ? ` (${fmtUsd6(j.amount)})` : ""}`, () => void call("Accept job", "acceptJob", [BigInt(a.id), BigInt(i)]).then(done).catch(() => {})),
                         btn(`d${i}`, `Dispute job ${n}`, () => setAsking({ title: `Dispute job ${n} · agreement #${a.id}`, note: "Work not done, poor quality or overbilling: say what is wrong.", label: "Dispute job", run: (h) => call("Dispute job", "disputeJob", [BigInt(a.id), BigInt(i), h]) }), true)];
                    return [];
                  }).slice(0, 6)}
                  {a.status === "ACTIVE" && !a.terminationRequested && btn("end", "Ask to end", () => setAsking({ title: `Ask to end agreement #${a.id}`, note: "The other company must confirm. Funded jobs are refunded and the rest cancelled.", label: "Request termination", run: (h) => call("Request termination", "requestTermination", [BigInt(a.id), h]) }), true)}
                  {a.status === "ACTIVE" && a.terminationRequested && a.terminationRequestedBy !== side && btn("confirm", "Confirm ending", () => void call("Confirm termination", "confirmTermination", [BigInt(a.id)]).then(done).catch(() => {}))}
                  {a.status === "ACTIVE" && a.terminationRequested && a.terminationRequestedBy === side && btn("withdraw", "Withdraw request to end", () => void call("Withdraw termination request", "withdrawTerminationRequest", [BigInt(a.id)]).then(done).catch(() => {}), true)}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {asking && (
        <Modal title={asking.title} subtitle={asking.note} onClose={() => setAsking(null)} footer={<><CancelButton onClick={() => setAsking(null)} /><SubmitButton form="svc-reason">{busy ? "Waiting for wallet…" : asking.label}</SubmitButton></>}>
          <form id="svc-reason" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            void (async () => asking.run(v.reason ? await anchor("SERVICE_REASON", { data: { reason: v.reason } }) : zeroHash))().then(() => (setAsking(null), done())).catch(() => {});
          }}>
            <Field label="Reason (optional, stored on IPFS)"><textarea name="reason" rows={3} className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
      {claiming && <ClaimJobModal a={claiming.a} index={claiming.index} onClose={() => setClaiming(null)} onDone={done} />}
      {proposing && <ProposeServiceModal kinds={kinds} defaultKind={defaultKind} onClose={() => setProposing(false)} onDone={done} />}
    </>
  );
}

function ClaimJobModal({ a, index, onClose, onDone }: { a: Agreement; index: number; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const claimed = !WEIGHT.has(a.kind) && !COUNTED.has(a.kind);
  const ids = (s: string) => s.split(/[\s,]+/).filter(Boolean).map((x) => BigInt(x.replace(/^#/, "")));
  return (
    <Modal title={`Bill job ${index + 1} · ${humanize(a.kind)} #${a.id}`} subtitle={claimed ? "Claimed service: state the units with evidence; the client accepts or disputes." : "Units are computed on-chain from what you reference, capped at the job budget."} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="claim-job">{busy ? "Waiting for wallet…" : "Sign & bill"}</SubmitButton></>}>
      <form id="claim-job" className="grid gap-4" onSubmit={(e) => {
        const v = formValues(e);
        void (async () => {
          const evidenceHash = files.length || v.note ? await anchor("SERVICE_CLAIM", { files, data: { agreement: a.id, job: index, note: v.note } }) : zeroHash;
          const refs = claimed ? [] : ids(v.refs);
          const checkpoints = COUNTED.has(a.kind) ? v.checkpoints.split(/[\s,]+/).filter(Boolean).map(Number) : [];
          if (COUNTED.has(a.kind) && checkpoints.length !== refs.length) throw toast("Give one checkpoint index per lot", "error");
          await send(`Bill job ${index + 1}`, { ...C.b2bServices, functionName: "claimJob", args: [BigInt(a.id), BigInt(index), refs, checkpoints, claimed ? BigInt(Math.round(Number(v.units))) : BigInt(0), evidenceHash] });
        })().then(() => (onClose(), onDone())).catch(() => {});
      }}>
        {!claimed && <Field label={refHint(a.kind)}><input name="refs" required className={inputClass} placeholder="e.g. 12, 15" /></Field>}
        {COUNTED.has(a.kind) && <Field label="Checkpoint index of each lot (passport entry)"><input name="checkpoints" required className={inputClass} placeholder="e.g. 4, 7" /></Field>}
        {claimed && <Field label={`Units (max ${a.maxUnitsPerJob})`}><input name="units" type="number" min={1} max={Number(a.maxUnitsPerJob)} required className={inputClass} /></Field>}
        <Field label="Note (optional)"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} /></Field>
        <FilePicker value={files} onChange={setFiles} docType="Service evidence" label="Evidence (timesheets, reports, photos)" />
      </form>
    </Modal>
  );
}

function ProposeServiceModal({ kinds, defaultKind, onClose, onDone }: { kinds?: readonly string[]; defaultKind: string; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [kind, setKind] = useState(defaultKind);
  const options = kinds ?? SERVICE_KINDS;
  return (
    <Modal title="Propose a service agreement" subtitle="Proposing signs version 1 with your wallet; the other company signs to make it active. The client funds each job into escrow." onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="svc-propose">{busy ? "Waiting for wallet…" : "Sign & propose"}</SubmitButton></>}>
      <form id="svc-propose" className="grid grid-cols-2 gap-4" onSubmit={(e) => {
        const v = formValues(e);
        if (!isAddress(v.counterparty) || (v.arbiter && !isAddress(v.arbiter))) return toast("Check the wallet addresses", "error");
        const escrowed = v.escrow === "yes";
        const maxUnits = WEIGHT.has(kind) ? BigInt(Math.round(Number(v.max) * 1000)) : BigInt(Math.round(Number(v.max)));
        void (async () => {
          const termsHash = await anchor("SERVICE_TERMS", { files, data: { terms: v.terms, kind } });
          await send("Propose service agreement", {
            ...C.b2bServices,
            functionName: "propose",
            args: [v.counterparty as Address, {
              service: { kind: SERVICE_KINDS.indexOf(kind as (typeof SERVICE_KINDS)[number]), provider: Number(v.provider), ratePerUnit: usd6(v.rate), maxUnitsPerJob: maxUnits, totalJobs: Number(v.jobs), jobInterval: Number(v.interval) * DAY, firstJobOffset: Number(v.first) * DAY },
              arbiter: (v.arbiter || zeroAddress) as Address,
              paymentToken: escrowed ? USDC.address : zeroAddress,
              reviewPeriod: Number(v.review) * DAY,
              maxMissed: Number(v.maxMissed),
              proposalExpiresAt: daysFromNow(Number(v.valid)),
              termsHash,
            }],
          });
        })().then(() => (onClose(), onDone())).catch(() => {});
      }}>
        <Field label="Counterparty company wallet" className="col-span-2"><input name="counterparty" required placeholder="0x…" className={inputClass} /></Field>
        <Field label="Service"><Select value={kind} onChange={(e) => setKind(e.target.value)}>{options.map((k) => <option key={k} value={k}>{humanize(k)}</option>)}</Select></Field>
        <Field label="Who provides it"><Select name="provider" defaultValue="0"><option value="0">We provide</option><option value="1">They provide</option></Select></Field>
        <Field label={`Rate per ${unitOf(kind)} (USD)`}><input name="rate" type="number" min="0.000001" step="0.000001" required className={inputClass} /></Field>
        <Field label={`Max per job (${WEIGHT.has(kind) ? "kg" : unitOf(kind) + "s"})`}><input name="max" type="number" min="0.001" step="0.001" required className={inputClass} /></Field>
        <Field label="Number of jobs"><input name="jobs" type="number" min={1} max={365} required defaultValue={12} className={inputClass} /></Field>
        <Field label="Every (days)"><input name="interval" type="number" min={1} max={365} required defaultValue={30} className={inputClass} /></Field>
        <Field label="First job in (days)"><input name="first" type="number" min={0} max={365} required defaultValue={7} className={inputClass} /></Field>
        <Field label="Missed jobs allowed"><input name="maxMissed" type="number" min={0} required defaultValue={1} className={inputClass} /></Field>
        <Field label="Payment"><Select name="escrow" defaultValue="yes"><option value="yes">USDC through escrow</option><option value="no">Off-chain</option></Select></Field>
        <Field label="Review period (days)"><input name="review" type="number" min={1} max={30} required defaultValue={7} className={inputClass} /></Field>
        <Field label="Proposal open for (days)"><input name="valid" type="number" min={1} max={60} required defaultValue={14} className={inputClass} /></Field>
        <Field label="Arbiter wallet (optional)"><input name="arbiter" placeholder="0x…" className={inputClass} /></Field>
        <Field label="Terms (private)" className="col-span-2"><textarea name="terms" rows={3} required className={`${inputClass} h-auto py-3`} placeholder="Scope, service levels, liability" /></Field>
        <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Service agreement" label="Signed contract or annexes (optional)" /></div>
      </form>
    </Modal>
  );
}
