"use client";

import { useState } from "react";
import { IconBeach, IconCheck, IconClock, IconPlus, IconX } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { confirmAction } from "@/components/ui/Confirm";
import { HrGate, useNote } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { LEAVE_TYPES, dayDate, dayRange, workerLabel, type HrHire, type HrLeave } from "@/lib/chain/hr";
import { fmtTime } from "@/lib/subgraph";

const tone: Record<string, BadgeTone> = { PENDING: "pending", APPROVED: "success", REJECTED: "danger" };
type Row = HrLeave & { hire: HrHire };

/** Leave on-chain (PayrollEngine): HR records or grants leave per hire; another officer decides requests. */
export default function LeavePage() {
  return (
    <>
      <PageHeader title="Leave" subtitle="Leave requests and grants recorded on-chain. Approved days count as paid leave (or excused) when pay is settled." />
      <HrGate what="manage leave">{(hr) => <Leave hires={hr.hires} />}</HrGate>
    </>
  );
}

function Leave({ hires }: { hires: HrHire[] }) {
  const { send, busy } = useChain();
  const note = useNote();
  const [tab, setTab] = useState("All");
  const [adding, setAdding] = useState(false);
  const all: Row[] = hires.flatMap((h) => h.leaveRequests.map((l) => ({ ...l, hire: h })));
  const rows = all.filter((l) => tab === "All" || l.status === tab.toUpperCase());
  const active = hires.filter((h) => h.status === "ACTIVE");

  const decide = async (l: Row, approve: boolean) => {
    const ok = await confirmAction({
      title: approve ? "Approve leave?" : "Reject leave?",
      message: `${workerLabel(l.hire.workerId)}: ${l.days.length} day(s) of ${l.leaveType.toLowerCase()} leave. Your wallet signs the decision.`,
      confirmLabel: approve ? "Approve" : "Reject",
      tone: approve ? undefined : "danger",
    });
    if (!ok) return;
    await send(approve ? "Approve leave" : "Reject leave", { ...C.payroll, functionName: "decideLeave", args: [BigInt(l.id), approve, await note("LEAVE_DECISION", "")] }).catch(() => {});
  };

  return (
    <>
      <div className="flex justify-end">
        <PrimaryButton icon={IconPlus} onClick={() => setAdding(true)} disabled={!active.length}>Record leave</PrimaryButton>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconClock} tone="orange" label="Waiting for decision" value={all.filter((l) => l.status === "PENDING").length} delta="" note="requests" />
        <StatCard deltaDir="none" icon={IconBeach} tone="green" label="Approved days" value={all.filter((l) => l.status === "APPROVED").reduce((n, l) => n + l.days.length, 0)} delta="" note="all time" />
        <StatCard deltaDir="none" icon={IconX} tone="gray" label="Rejected" value={all.filter((l) => l.status === "REJECTED").length} delta="" note="requests" />
      </div>

      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={["All", "Pending", "Approved", "Rejected"].map((k) => ({ key: k, label: k, count: k === "All" ? all.length : all.filter((l) => l.status === k.toUpperCase()).length }))} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {rows.length === 0 ? (
            <Empty>{active.length ? `No ${tab === "All" ? "" : tab.toLowerCase()} leave on-chain.` : "No active hires yet: leave is recorded against an approved hire (Jobs)."}</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Request", "Worker", "Type", "Days", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">#{l.id}<span className="block text-xs font-normal text-ink/60">{fmtTime(l.requestedAt)}</span></td>
                    <td className="px-3">{workerLabel(l.hire.workerId)}<span className="block text-xs text-ink/60">{l.hire.position.title} · site #{l.hire.site.id}</span></td>
                    <td className="px-3">{l.leaveType.charAt(0) + l.leaveType.slice(1).toLowerCase()}</td>
                    <td className="px-3">{l.days.length}<span className="block text-xs text-ink/60">{dayDate(l.days[0])}{l.days.length > 1 ? ` → ${dayDate(l.days[l.days.length - 1])}` : ""}</span></td>
                    <td className="px-3"><StatusBadge tone={tone[l.status] ?? "neutral"}>{l.status.charAt(0) + l.status.slice(1).toLowerCase()}</StatusBadge></td>
                    <td className="px-3 text-right">
                      {l.status === "PENDING" && (
                        <span className="flex justify-end gap-2">
                          <button disabled={!!busy} onClick={() => void decide(l, true)} className="inline-flex items-center gap-1 rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">
                            <IconCheck className="size-3.5" /> Approve
                          </button>
                          <button disabled={!!busy} onClick={() => void decide(l, false)} className="text-xs text-ink/60 underline">Reject</button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {adding && (
        <Modal
          title="Record leave"
          subtitle="A request is decided by another officer; a grant (HR) applies at once. Your wallet signs it."
          onClose={() => setAdding(false)}
          footer={<><CancelButton onClick={() => setAdding(false)} /><SubmitButton form="leave-form">{busy ? "Waiting for wallet…" : "Sign & record"}</SubmitButton></>}
        >
          <form
            id="leave-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={async (e) => {
              const v = formValues(e);
              if (v.to < v.from) return toast("The end date is before the start date", "error");
              const days = dayRange(v.from, v.to, true);
              if (!days.length) return toast("Those dates have no workdays", "error");
              if (days.length > 31) return toast("Record at most 31 days at a time", "error");
              const fn = v.mode === "grant" ? "grantLeave" : "requestLeave";
              try {
                const reason = await note("LEAVE_REASON", v.reason, { from: v.from, to: v.to });
                await send(v.mode === "grant" ? "Grant leave" : "Request leave", { ...C.payroll, functionName: fn, args: [BigInt(v.hire), Number(v.type), days, reason] });
                setAdding(false);
                setTab(v.mode === "grant" ? "Approved" : "Pending");
              } catch {
                /* reported by send() */
              }
            }}
          >
            <Field label="Worker (hire)" className="col-span-2">
              <Select name="hire" required defaultValue="">
                <option value="" disabled>Select worker</option>
                {active.map((h) => <option key={h.id} value={h.id}>{workerLabel(h.workerId)} · {h.position.title} · hire #{h.id}</option>)}
              </Select>
            </Field>
            <Field label="Type">
              <Select name="type" defaultValue="2">
                {LEAVE_TYPES.map((t, i) => (i ? <option key={t} value={String(i)}>{t}</option> : null))}
              </Select>
            </Field>
            <Field label="Record as">
              <Select name="mode" defaultValue="request">
                <option value="request">Request (needs a decision)</option>
                <option value="grant">Grant now (HR)</option>
              </Select>
            </Field>
            <Field label="From"><input name="from" type="date" required className={inputClass} /></Field>
            <Field label="To"><input name="to" type="date" required className={inputClass} /></Field>
            <Field label="Reason (stored on IPFS, private)" className="col-span-2">
              <textarea name="reason" rows={3} className={`${inputClass} h-auto py-3`} placeholder="Optional" />
            </Field>
          </form>
        </Modal>
      )}
    </>
  );
}
