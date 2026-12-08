"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft, IconBriefcase, IconCash, IconWallet } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { HrGate, useNote } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { dayDate, fmtRwf, workerLabel, type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime } from "@/lib/subgraph";
import { isAddress } from "viem";

/** One worker on-chain: wallet, jobs (hires), pay periods and payments, with wallet change and termination. */
export function WorkerDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Link href="/miner/workers" className="mb-4 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Workers</Link>
      <HrGate what="see this worker">{(hr) => <Detail hr={hr} workerId={decodeURIComponent(id).toLowerCase()} />}</HrGate>
    </>
  );
}

type Dialog = { kind: "wallet" } | { kind: "terminate"; hireId: string; end: boolean } | null;

function Detail({ hr, workerId }: { hr: ReturnType<typeof useCompanyHr>; workerId: string }) {
  const { send, busy } = useChain();
  const note = useNote();
  const [dialog, setDialog] = useState<Dialog>(null);
  const w = hr.workers.find((x) => x.id.toLowerCase() === workerId);
  if (!w) return <Empty>This worker is not registered to your company on-chain.</Empty>;
  const hires = hr.hires.filter((h) => h.workerId.toLowerCase() === workerId);
  const payments = hr.payments.filter((p) => p.payeeId.toLowerCase() === workerId);
  const periods = hires.flatMap((h) => h.periods.map((p) => ({ ...p, title: h.position.title })));
  const isCompany = hr.me.has("MINER");
  const close = () => setDialog(null);

  return (
    <>
      <PageHeader title={workerLabel(w.id)} subtitle={`${w.active ? "Active" : "Inactive"} · site ${w.site ? `#${w.site.id}` : "—"} · ${w.daysWorked} days worked`} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5">
          <CardTitle icon={IconWallet}>Wallet</CardTitle>
          <p className="mt-3 break-all font-mono text-xs">{w.wallet}</p>
          <p className="mt-2 text-xs text-ink/60">Last attendance: {w.lastAttendanceDay ? dayDate(w.lastAttendanceDay) : "—"}</p>
          <button onClick={() => setDialog({ kind: "wallet" })} className="mt-4 rounded-full border border-gray-200 px-4 py-2 text-xs font-medium">Change wallet</button>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <CardTitle icon={IconBriefcase}>Jobs</CardTitle>
          {hires.length === 0 ? <Empty>No hires for this worker.</Empty> : (
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {hires.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span><b className="font-medium">{h.position.title}</b> · hire #{h.id} · {fmtRwf(h.position.rate)} {h.position.basis === "DAILY" ? "/ day" : "/ month"}<span className="block text-xs text-ink/60">Started {fmtTime(h.startedAt)} · owed {fmtRwf(h.owed)} · {h.unexcusedAbsences} unexcused absences</span></span>
                  <span className="flex items-center gap-2">
                    <StatusBadge tone={h.status === "ACTIVE" ? "success" : "neutral"}>{h.status.charAt(0) + h.status.slice(1).toLowerCase()}</StatusBadge>
                    {h.status === "ACTIVE" && !h.terminationRequested && <button onClick={() => setDialog({ kind: "terminate", hireId: h.id, end: false })} className="text-xs text-ink/60 underline">Request termination</button>}
                    {h.status === "ACTIVE" && isCompany && <button onClick={() => setDialog({ kind: "terminate", hireId: h.id, end: true })} className="text-xs text-danger underline">End employment</button>}
                    {h.terminationRequested && h.status === "ACTIVE" && <StatusBadge tone="pending">Termination requested</StatusBadge>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="p-5">
        <CardTitle icon={IconCash}>Pay</CardTitle>
        {periods.length === 0 && payments.length === 0 ? <Empty>No settled pay periods or payments yet.</Empty> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Record", "Details", "Net", "When"].map((h) => <th key={h} className="px-3 py-2.5 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {periods.map((p) => <tr key={p.id} className="border-b border-gray-100"><td className="px-3 py-2.5">Period {p.period} · {p.title}</td><td className="px-3">{p.worked} worked · {p.paidLeave} leave · {p.unexcused} absent</td><td className="px-3">{fmtRwf(p.net)}</td><td className="px-3">{fmtTime(p.settledAt)}</td></tr>)}
                {payments.map((p) => <tr key={p.id} className="border-b border-gray-100"><td className="px-3 py-2.5">Payment #{p.id}</td><td className="px-3">{p.category.toLowerCase()} · {p.method.toLowerCase().replace(/_/g, " ")} · {p.status.toLowerCase().replace(/_/g, " ")}</td><td className="px-3">{p.currency} {Number(p.amount).toLocaleString()}</td><td className="px-3">{fmtTime(p.recordedAt)}</td></tr>)}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {dialog?.kind === "wallet" && (
        <Modal title="Change wallet" subtitle="The worker confirms the new wallet from it before it takes effect." onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="wallet-form">{busy ? "Waiting for wallet…" : "Sign & propose"}</SubmitButton></>}>
          <form id="wallet-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            if (!isAddress(v.wallet)) return toast("Enter a wallet address", "error");
            void send("Change worker wallet", { ...C.workforce, functionName: "setWorkerWallet", args: [w.id, v.wallet] }).then(close).catch(() => {});
          }}>
            <Field label="New wallet"><input name="wallet" required placeholder="0x…" pattern="^0x[0-9a-fA-F]{40}$" className={inputClass} /></Field>
          </form>
        </Modal>
      )}
      {dialog?.kind === "terminate" && (
        <Modal title={dialog.end ? "End employment" : "Request termination"} subtitle={dialog.end ? "Ends the hire and offboards the worker. Owed pay stays payable." : "The company account decides; the reason is pinned to IPFS."} onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="term-form">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
          <form id="term-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            void (async () => send(dialog.end ? "End employment" : "Request termination", { ...C.siteOps, functionName: dialog.end ? "endEmployment" : "requestTermination", args: [BigInt(dialog.hireId), await note("TERMINATION_REASON", v.reason)] }))().then(close).catch(() => {});
          }}>
            <Field label="Reason (IPFS, private)"><textarea name="reason" rows={4} required className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
