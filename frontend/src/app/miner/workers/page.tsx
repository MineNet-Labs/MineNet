"use client";

import Link from "next/link";
import { useState } from "react";
import { IconPlus, IconUserCheck, IconUserOff, IconUsers } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { HrGate } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C, short32 } from "@/lib/chain/contracts";
import { dayDate, workerLabel, type HrHire, type HrSite, type HrWorker } from "@/lib/chain/hr";
import { isAddress } from "viem";

/** The company's workers on-chain (WorkforceManager): staff code, wallet, site and current job. */
export default function WorkersPage() {
  return (
    <>
      <PageHeader title="Workers" subtitle="Everyone registered to your company on-chain. Workers are identified by a staff code and their wallet; names stay off the public chain." />
      <HrGate what="manage workers">{(hr) => <Workers sites={hr.sites} workers={hr.workers} hires={hr.hires} />}</HrGate>
    </>
  );
}

function Workers({ sites, workers, hires }: { sites: HrSite[]; workers: HrWorker[]; hires: HrHire[] }) {
  const { send, busy } = useChain();
  const [tab, setTab] = useState("Active");
  const [adding, setAdding] = useState(false);
  const jobOf = (w: HrWorker) => hires.find((h) => h.workerId === w.id && h.status === "ACTIVE");
  const rows = workers.filter((w) => (tab === "Active" ? w.active : !w.active));

  return (
    <>
      <div className="flex justify-end">
        <PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!sites.length}>Register worker</PrimaryButton>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconUsers} tone="green" label="Active workers" value={workers.filter((w) => w.active).length} delta="" note="on-chain" />
        <StatCard deltaDir="none" icon={IconUserCheck} tone="green" label="In a job" value={workers.filter((w) => jobOf(w)).length} delta="" note="active hires" />
        <StatCard deltaDir="none" icon={IconUserOff} tone="gray" label="Inactive" value={workers.filter((w) => !w.active).length} delta="" note="workers" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={["Active", "Inactive"].map((k) => ({ key: k, label: k, count: workers.filter((w) => (k === "Active" ? w.active : !w.active)).length }))} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {rows.length === 0 ? (
            <Empty>{workers.length ? `No ${tab.toLowerCase()} workers.` : "No workers on-chain yet. Register one, or submit a hire from Jobs."}</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Worker", "Wallet", "Site", "Job", "Days worked", "Last attendance", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((w) => {
                  const job = jobOf(w);
                  return (
                    <tr key={w.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium"><Link href={`/miner/workers/${w.id}`} className="hover:text-[#1F5B3A] hover:underline">{workerLabel(w.id)}</Link></td>
                      <td className="px-3 font-mono text-xs">{w.wallet.slice(0, 6)}…{w.wallet.slice(-4)}</td>
                      <td className="px-3">{w.site ? `#${w.site.id}` : "—"}</td>
                      <td className="px-3">{job ? job.position.title : <span className="text-ink/50">—</span>}</td>
                      <td className="px-3">{w.daysWorked}</td>
                      <td className="px-3">{w.lastAttendanceDay ? dayDate(w.lastAttendanceDay) : "—"}</td>
                      <td className="px-3 text-right">
                        <button
                          disabled={!!busy}
                          onClick={() => void send(w.active ? "Deactivate worker" : "Reactivate worker", { ...C.workforce, functionName: "setWorkerActive", args: [w.id, !w.active] }).catch(() => {})}
                          className="text-xs text-ink/60 underline disabled:opacity-50"
                        >
                          {w.active ? "Deactivate" : "Reactivate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      <p className="text-sm text-ink/60"><StatusBadge tone="info">Tip</StatusBadge> Workers hired through <Link href="/miner/jobs" className="underline">Jobs</Link> are registered when the company approves the hire.</p>

      {adding && (
        <Modal title="Register worker" subtitle="Use a staff code, not the person's name: the chain is public." onClose={() => setAdding(false)} footer={<><CancelButton onClick={() => setAdding(false)} /><SubmitButton form="worker-form">{busy ? "Waiting for wallet…" : "Sign & register"}</SubmitButton></>}>
          <form
            id="worker-form"
            className="grid gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              if (!isAddress(v.wallet)) return toast("Enter the worker's wallet address", "error");
              if (new TextEncoder().encode(v.code).length > 31) return toast("Keep the staff code under 32 characters", "error");
              void send("Register worker", { ...C.workforce, functionName: "registerWorker", args: [short32(v.code.trim()), v.wallet, BigInt(v.site)] }).then(() => setAdding(false)).catch(() => {});
            }}
          >
            <Field label="Staff code"><input name="code" required placeholder="WRK-0042" className={inputClass} /></Field>
            <Field label="Worker wallet"><input name="wallet" required placeholder="0x…" pattern="^0x[0-9a-fA-F]{40}$" className={inputClass} /></Field>
            <Field label="Site"><Select name="site" required defaultValue={sites[0]?.id}>{sites.map((s) => <option key={s.id} value={s.id}>#{s.id} · {s.district}</option>)}</Select></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
