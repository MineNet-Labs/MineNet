"use client";

import Link from "next/link";
import { useState } from "react";
import { zeroHash } from "viem";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, StatusBadge, SubmitButton, formValues, inputClass } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { HrGate, useNote } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { dayDate, fmtRwf, workerLabel, type HrHire, type HrLeave, type HrPosition, type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime, humanize } from "@/lib/subgraph";

type Item =
  | { kind: "position"; key: string; at: string; p: HrPosition }
  | { kind: "hire"; key: string; at: string; h: HrHire }
  | { kind: "leave"; key: string; at: string; h: HrHire; l: HrLeave }
  | { kind: "termination"; key: string; at: string; h: HrHire };

/** Everything waiting for the company's signature on-chain: positions, hires, leave and terminations. */
export default function ApprovalsPage() {
  return (
    <>
      <PageHeader title="Approvals" subtitle="Requests from your site managers and HR that need the company's decision. Approving or rejecting is signed by your wallet." />
      <HrGate what="see approvals">{(hr) => <Inbox hr={hr} />}</HrGate>
    </>
  );
}

function Inbox({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { send, busy } = useChain();
  const note = useNote();
  const [tab, setTab] = useState("all");
  const [position, setPosition] = useState<HrPosition | null>(null);
  const done = () => void hr.refetch();

  const items: Item[] = [
    ...hr.positions.filter((p) => p.status === "REQUESTED").map((p) => ({ kind: "position" as const, key: `p${p.id}`, at: p.createdAt, p })),
    ...hr.hires.filter((h) => h.status === "PENDING").map((h) => ({ kind: "hire" as const, key: `h${h.id}`, at: h.submittedAt, h })),
    ...hr.hires.flatMap((h) => h.leaveRequests.filter((l) => l.status === "PENDING").map((l) => ({ kind: "leave" as const, key: `l${l.id}`, at: l.requestedAt, h, l }))),
    ...hr.hires.filter((h) => h.status === "ACTIVE" && h.terminationRequested).map((h) => ({ kind: "termination" as const, key: `t${h.id}`, at: h.submittedAt, h })),
  ].sort((a, b) => Number(b.at) - Number(a.at));
  const kinds = ["all", "position", "hire", "leave", "termination"];
  const rows = items.filter((i) => tab === "all" || i.kind === tab);

  const act = (label: string, call: Parameters<typeof send>[1]) => void send(label, call).then(done).catch(() => {});
  const leaveDecision = async (l: HrLeave, approve: boolean) => act(approve ? "Approve leave" : "Reject leave", { ...C.payroll, functionName: "decideLeave", args: [BigInt(l.id), approve, await note("LEAVE_DECISION", "")] });
  const endJob = async (h: HrHire) => act("End employment", { ...C.siteOps, functionName: "endEmployment", args: [BigInt(h.id), await note("TERMINATION", "Termination request approved")] });

  return (
    <Card className="pt-5">
      <div className="border-b border-gray-100 px-5">
        <Tabs value={tab} onChange={setTab} items={kinds.map((k) => ({ key: k, label: k === "all" ? "All" : humanize(k) + "s", count: k === "all" ? items.length : items.filter((i) => i.kind === k).length }))} />
      </div>
      <div className="divide-y divide-gray-100 px-5 py-2 text-sm">
        {hr.loading ? <p className="py-4 text-ink/60">Reading requests…</p> : rows.length === 0 ? <Empty>Nothing waiting for a decision.</Empty> : rows.map((i) => (
          <div key={i.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-medium"><StatusBadge tone="pending">{humanize(i.kind)}</StatusBadge> {describe(i)}</p>
              <p className="text-xs text-ink/60">Site #{i.kind === "position" ? i.p.site.id : i.h.site.id} · {fmtTime(i.at)}</p>
            </div>
            <span className="flex gap-2">
              {i.kind === "position" && <Btn busy={!!busy} onClick={() => setPosition(i.p)}>Decide</Btn>}
              {i.kind === "hire" && <>
                <Btn busy={!!busy} onClick={() => act("Approve hire", { ...C.siteOps, functionName: "decideHire", args: [BigInt(i.h.id), true, zeroHash] })}>Approve</Btn>
                <Btn busy={!!busy} muted onClick={() => act("Reject hire", { ...C.siteOps, functionName: "decideHire", args: [BigInt(i.h.id), false, zeroHash] })}>Reject</Btn>
              </>}
              {i.kind === "leave" && <>
                <Btn busy={!!busy} onClick={() => void leaveDecision(i.l, true)}>Approve</Btn>
                <Btn busy={!!busy} muted onClick={() => void leaveDecision(i.l, false)}>Reject</Btn>
              </>}
              {i.kind === "termination" && <>
                <Btn busy={!!busy} onClick={() => void endJob(i.h)}>End employment</Btn>
                <Link href={`/miner/workers/${i.h.worker?.id ?? i.h.workerId}`} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs">Open worker</Link>
              </>}
            </span>
          </div>
        ))}
      </div>

      {position && (
        <Modal title={`Position request · ${position.title}`} subtitle={`Site #${position.site.id} asks for ${position.requestedHeadcount} at ${fmtRwf(position.rate)} ${position.basis === "DAILY" ? "a day" : "a month"}. Approve fewer, or 0 to reject.`} onClose={() => setPosition(null)} footer={<><CancelButton onClick={() => setPosition(null)} /><SubmitButton form="pos-form">{busy ? "Waiting for wallet…" : "Sign decision"}</SubmitButton></>}>
          <form id="pos-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            void (async () => send(Number(v.approved) ? "Approve position" : "Reject position", { ...C.siteOps, functionName: "decidePosition", args: [BigInt(position.id), Number(v.approved), await note("POSITION_DECISION", v.note)] }))().then(() => (setPosition(null), done())).catch(() => {});
          }}>
            <Field label="Approved headcount"><input name="approved" type="number" min={0} max={position.requestedHeadcount} required defaultValue={position.requestedHeadcount} className={inputClass} /></Field>
            <Field label="Note (optional, stored on IPFS)"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
    </Card>
  );
}

function describe(i: Item) {
  if (i.kind === "position") return `${i.p.title}: ${i.p.requestedHeadcount} wanted`;
  if (i.kind === "hire") return `${workerLabel(i.h.workerId)} for ${i.h.position.title}`;
  if (i.kind === "leave") return `${workerLabel(i.h.workerId)}: ${humanize(i.l.leaveType)} leave, ${i.l.days.length} days from ${dayDate(Number(i.l.days[0]))}`;
  return `${workerLabel(i.h.workerId)} (${i.h.position.title}): HR asks to end the job`;
}

function Btn({ children, onClick, busy, muted }: { children: React.ReactNode; onClick: () => void; busy: boolean; muted?: boolean }) {
  return <button disabled={busy} onClick={onClick} className={muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{children}</button>;
}
