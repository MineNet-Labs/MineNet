"use client";

import { useMemo, useState } from "react";
import { IconCash, IconClock, IconDownload, IconFileInvoice, IconPlus, IconReceipt, IconUsers, IconWallet } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { confirmAction } from "@/components/ui/Confirm";
import { MONTHS, fmtNum, today, type PayLine, type PayRun } from "@/lib/data";
import { getState, update, useStore } from "@/lib/store";
import { buildLines as linesFor, daysUntilDate, fundPayroll, nextPayDate, payFromWallet, setAutoPay, short, workerWallet } from "@/lib/wallet";
import { ConnectWalletModal } from "@/components/wallet/ConnectWallet";
import { downloadCSV, downloadFile } from "@/lib/csv";
import { Split } from "@/components/Split";

const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

/** Monthly salaries from attendance: days worked × daily rate, minus RSSB pension. */
export default function PayrollPage() {
  const state = useStore((s) => s);
  const { payruns, workers, attendance } = state;
  const months = useMemo(() => [...new Set(attendance.map((a) => a.date.slice(0, 7)))].sort().reverse(), [attendance]);
  const [month, setMonth] = useState(months[0] ?? "2025-08");
  const [openId, setOpenId] = useState<string | null>(payruns[0]?.id ?? null);
  const run = payruns.find((r) => r.id === openId);
  const worker = (id: string) => workers.find((w) => w.id === id);

  const buildLines = (m: string): PayLine[] => linesFor(getState(), m);
  const [modal, setModal] = useState<null | "fund" | "connect">(null);
  const pw = state.payrollWallet;
  const next = nextPayDate(pw.payDay);
  const daysLeft = daysUntilDate(next);
  const due = payruns.find((r) => r.status !== "Paid");
  const need = due?.lines.reduce((n, l) => n + l.net, 0) ?? 0;

  const createRun = async () => {
    const id = `PAY-${month}`;
    if (getState().payruns.some((r) => r.id === id)) {
      setOpenId(id);
      return toast(`A pay run for ${monthLabel(month)} already exists`, "info");
    }
    const lines = buildLines(month);
    if (!lines.length) return toast("No attendance recorded for that month", "error");
    if (!(await confirmAction({ title: `Prepare ${monthLabel(month)} payroll?`, message: `${lines.length} workers, calculated from attendance. You can review it before paying.`, confirmLabel: "Prepare" }))) return;
    update((s) => ({ payruns: [{ id, month, status: "Draft" as const, lines, created: today() }, ...s.payruns] }));
    setOpenId(id);
    toast(`Draft payroll ${id} prepared`);
  };

  const recalc = (r: PayRun) => {
    update((s) => ({ payruns: s.payruns.map((x) => (x.id === r.id ? { ...x, lines: buildLines(r.month) } : x)) }));
    toast("Recalculated from the latest attendance", "info");
  };

  const pay = async (r: PayRun) => {
    const total = r.lines.reduce((n, l) => n + l.net, 0);
    if (!state.walletAddress) return setModal("connect");
    if (!(await confirmAction({ title: "Pay all salaries now?", message: `RWF ${fmtNum(total)} goes from the payroll wallet to ${r.lines.length} workers' wallets. This can't be undone.`, confirmLabel: "Pay now" }))) return;
    const res = payFromWallet(r.id, "manual");
    if (!res.ok) return toast(res.error!, "error");
    toast(`Payroll ${r.id} paid`);
  };

  const payslip = (r: PayRun, l: PayLine) => {
    const w = worker(l.workerId);
    downloadFile(
      `payslip-${l.workerId}-${r.month}.txt`,
      [
        `PAYSLIP · ${state.org.name}`,
        `Period: ${monthLabel(r.month)}`,
        `Worker: ${w?.name} (${l.workerId}) · ${w?.category}`,
        "",
        `Days worked: ${l.days}`,
        `Daily rate: RWF ${fmtNum(l.rate)}`,
        `Gross: RWF ${fmtNum(l.gross)}`,
        `RSSB pension (3%): RWF ${fmtNum(l.deductions)}`,
        `Net pay: RWF ${fmtNum(l.net)}`,
        "",
        `Status: ${r.status}${r.paid ? ` on ${r.paid}` : ""}`,
      ].join("\n"),
    );
    toast("Payslip downloaded");
  };

  const totals = (r?: PayRun) => ({ gross: r?.lines.reduce((n, l) => n + l.gross, 0) ?? 0, net: r?.lines.reduce((n, l) => n + l.net, 0) ?? 0 });
  const t = totals(run);

  return (
    <>
      <PageHeader
        title="Payroll"
        subtitle="Salaries come from attendance (days worked × daily rate, minus the 3% RSSB pension) and are paid from your payroll wallet automatically on pay day."
        actions={
          <div className="flex items-center gap-3">
            <div className="w-40">
              <Select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Payroll month">
                {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </Select>
            </div>
            <PrimaryButton icon={IconPlus} onClick={createRun}>Prepare payroll</PrimaryButton>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard deltaDir="none" icon={IconUsers} tone="green" label="Workers in run" value={run?.lines.length ?? 0} delta="" note={run ? monthLabel(run.month) : ""} spark={[3, 4, 4, 5, 5, 6, 6]} />
        <StatCard deltaDir="none" icon={IconCash} tone="orange" label="Gross (RWF)" value={fmtNum(t.gross)} delta="" note="before deductions" spark={[3, 4, 3, 5, 4, 6, 6]} />
        <StatCard deltaDir="none" icon={IconReceipt} tone="violet" label="Net pay (RWF)" value={fmtNum(t.net)} delta="" note="to workers" spark={[3, 4, 3, 5, 4, 6, 6]} />
        <StatCard deltaDir="none" icon={IconClock} tone="gray" label="Runs waiting" value={payruns.filter((r) => r.status !== "Paid").length} delta="" note="not paid yet" spark={[1, 1, 2, 1, 1, 1, 1]} />
      </div>

      <Card className="flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
        <span className="grid size-14 place-items-center rounded-full bg-primary-soft"><IconWallet className="size-7 text-[#1F5B3A]" /></span>
        <div>
          <p className="text-sm text-ink/60">Payroll wallet</p>
          <p className="font-heading text-[28px] leading-tight font-bold">RWF {fmtNum(pw.balance)}</p>
          <p className="text-xs text-ink/60">{state.walletAddress ? `Funded from ${short(state.walletAddress)}` : "Connect your wallet to fund it"}</p>
        </div>
        <div className="min-w-[220px] flex-1">
          <p className="text-sm text-ink/60">Next automatic payout</p>
          <p className="text-lg font-semibold">{pw.auto ? `${next.toDateString().slice(4)} · in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` : "Automatic pay is off"}</p>
          <p className={`text-xs ${pw.balance >= need ? "text-[#1F5B3A]" : "text-accent"}`}>
            {due ? (pw.balance >= need ? `Enough for ${monthLabel(due.month)} (RWF ${fmtNum(need)})` : `Top up RWF ${fmtNum(need - pw.balance)} to cover ${monthLabel(due.month)}`) : "Every pay run is paid"}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={pw.auto} onChange={(e) => (setAutoPay(e.target.checked, pw.payDay), toast(e.target.checked ? "Automatic pay on" : "Automatic pay off", "info"))} className="size-4 accent-[#1F5B3A]" />
            Pay automatically on day
          </label>
          <div className="w-20">
            <Select value={String(pw.payDay)} onChange={(e) => setAutoPay(pw.auto, Number(e.target.value))} aria-label="Pay day">
              {[1, 5, 10, 15, 20, 25, 28].map((d) => <option key={d} value={String(d)}>{d}</option>)}
            </Select>
          </div>
        </div>
        <PrimaryButton icon={state.walletAddress ? IconPlus : IconWallet} onClick={() => setModal(state.walletAddress ? "fund" : "connect")}>{state.walletAddress ? "Add funds" : "Connect wallet"}</PrimaryButton>
      </Card>

      <Split cols="xl:grid-cols-[300px_1fr]">
        <Card className="p-5">
          <CardTitle icon={IconFileInvoice}>Pay runs</CardTitle>
          <ul className="mt-3 space-y-1.5">
            {payruns.map((r) => (
              <li key={r.id}>
                <button onClick={() => setOpenId(r.id)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm ${r.id === openId ? "bg-primary-soft" : "hover:bg-page"}`}>
                  <span><b className="font-medium">{monthLabel(r.month)}</b><span className="block text-xs text-ink/60">{r.lines.length} workers</span></span>
                  <StatusBadge tone={r.status === "Paid" ? "success" : r.status === "Approved" ? "blue" : "pending"}>{r.status === "Paid" && r.by === "auto" ? "Paid automatically" : r.status}</StatusBadge>
                </button>
              </li>
            ))}
            {payruns.length === 0 && <li className="text-sm text-ink/60">No pay runs yet.</li>}
          </ul>
        </Card>

        <Card className="pt-5">
          {!run ? (
            <div className="p-6"><Empty>Prepare a payroll to see it here.</Empty></div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 px-5">
                <CardTitle icon={IconCash} iconClass="text-[#1F5B3A]">{monthLabel(run.month)} · {run.id}</CardTitle>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      downloadCSV(run.id, run.lines, [
                        ["Worker ID", (l) => l.workerId],
                        ["Name", (l) => worker(l.workerId)?.name ?? ""],
                        ["Days", (l) => l.days],
                        ["Daily rate", (l) => l.rate],
                        ["Gross", (l) => l.gross],
                        ["RSSB", (l) => l.deductions],
                        ["Net", (l) => l.net],
                      ]);
                      toast("Payroll exported");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm hover:bg-page"
                  >
                    <IconDownload className="size-4" /> Export
                  </button>
                  {run.status === "Draft" && (
                    <button onClick={() => recalc(run)} className="rounded-full border border-gray-200 px-4 py-2 text-sm hover:bg-page">Recalculate</button>
                  )}
                  {run.status !== "Paid" && (
                    <button onClick={() => pay(run)} className="rounded-full bg-[#1F5B3A] px-5 py-2 text-sm font-medium text-white hover:bg-primary">Pay RWF {fmtNum(t.net)}</button>
                  )}
                </div>
              </div>
              <div className="mt-4 overflow-x-auto px-2 pb-4">
                <table className="w-full text-left text-sm">
                  <thead className="bg-head">
                    <tr>{["Worker", "Category", "Days", "Daily rate", "Gross", "RSSB 3%", "Net", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {run.lines.map((l) => (
                      <tr key={l.workerId} className="border-b border-gray-100 last:border-0">
                        <td className="px-3 py-2.5 font-medium">{worker(l.workerId)?.name ?? l.workerId}</td>
                        <td className="px-3">{worker(l.workerId)?.category}<span className="block font-mono text-[11px] text-ink/50">{short(workerWallet(l.workerId))}</span></td>
                        <td className="px-3">{l.days}</td>
                        <td className="px-3">{fmtNum(l.rate)}</td>
                        <td className="px-3">{fmtNum(l.gross)}</td>
                        <td className="px-3">{fmtNum(l.deductions)}</td>
                        <td className="px-3 font-medium">{fmtNum(l.net)}</td>
                        <td className="px-3 text-right"><button onClick={() => payslip(run, l)} className="text-xs font-medium text-accent hover:underline">Payslip</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      </Split>

      {modal === "connect" && <ConnectWalletModal onClose={() => setModal(null)} onConnected={() => setModal("fund")} />}
      {modal === "fund" && (
        <Modal title="Add funds to the payroll wallet" subtitle="The money waits there and goes to your workers automatically on pay day." onClose={() => setModal(null)} footer={<><CancelButton onClick={() => setModal(null)} /><SubmitButton form="fund-form">Add funds</SubmitButton></>}>
          <form
            id="fund-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              fundPayroll(Number(v.amount));
              toast(`RWF ${fmtNum(Number(v.amount))} added to the payroll wallet`);
              setModal(null);
            }}
          >
            <Field label="Amount (RWF)" className="col-span-2"><input name="amount" type="number" min={1000} step={1000} required defaultValue={Math.max(100000, need - pw.balance)} className={inputClass} /></Field>
            <div className="col-span-2 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border-2 border-[#1F5B3A] bg-primary-soft/40 p-3 text-sm"><b className="block">Connected wallet</b><span className="font-mono text-xs">{short(state.walletAddress)}</span></div>
              <div className="rounded-2xl border border-gray-200 p-3 text-sm text-ink/50"><b className="block">Mobile banking</b>Coming soon</div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
