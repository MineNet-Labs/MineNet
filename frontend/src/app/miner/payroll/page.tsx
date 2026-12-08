"use client";

import { useEffect, useState } from "react";
import { IconCash, IconCoin, IconReceipt, IconSettings } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, StatCard, StatusBadge, SubmitButton, formValues, inputClass } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Go } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C, USDC } from "@/lib/chain/contracts";
import { fmtRwf, workerLabel, type useCompanyHr } from "@/lib/chain/hr";
import { fmtTime, shortHex, useSubgraph } from "@/lib/subgraph";
import { formatUnits, maxUint256, parseUnits, zeroAddress, type Address } from "viem";

/** Working-day masks (bit 0 = Monday), as PayPolicy.workdays takes them. */
const WORKWEEKS: [number, string][] = [[31, "Monday to Friday"], [63, "Monday to Saturday"], [127, "Every day"]];
/** A workday mask as text: "Mon–Sat" or "4 days a week". */
const workweek = (mask: number) => WORKWEEKS.find(([m]) => m === mask)?.[1] ?? `${mask.toString(2).split("").filter((b) => b === "1").length} days a week`;

type Policy = { id: string; site: { id: string }; payer: string; workdays: number; graceDays: number; noShowAlert: number; absencePenaltyBps: number; restDayOvertimeBps: number; holidayOvertimeBps: number; primaryToken: string; secondaryToken: string };

/** Payroll on-chain (PayrollEngine): each site's pay policy, the payer's allowance, and settling pay from attendance. */
export default function PayrollPage() {
  return (
    <>
      <PageHeader title="Payroll" subtitle="Pay is settled on-chain from recorded attendance and leave, and paid in USDC from the site's payer wallet. Anyone can settle; unpaid wages stay owed until the payer can cover them." />
      <HrGate what="run payroll">{(hr) => <Payroll hr={hr} />}</HrGate>
    </>
  );
}

function Payroll({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { send, read, busy, address } = useChain();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [policyFor, setPolicyFor] = useState<string | null>(null);
  const [allowance, setAllowance] = useState<bigint | null>(null);
  const { data, refetch } = useSubgraph<{ payPolicies: Policy[] }>(
    ["pay-policies", hr.org],
    `query($org: String!) { payPolicies(where: { site_: { organization: $org } }) { id site { id } payer workdays graceDays noShowAlert absencePenaltyBps restDayOvertimeBps holidayOvertimeBps primaryToken secondaryToken } }`,
    { org: hr.org ?? "" },
    { enabled: Boolean(hr.org), refetchMs: 30_000 },
  );
  const policies = data?.payPolicies ?? [];
  const policyOf = (siteId: string) => policies.find((p) => p.site.id === siteId);
  const isCompany = hr.me.has("MINER");
  const payerIsMe = policies.some((p) => p.payer.toLowerCase() === address);

  const loadAllowance = () => {
    if (!address) return;
    void read<bigint>({ ...USDC, functionName: "allowance", args: [address as Address, C.payroll.address] }).then(setAllowance).catch(() => setAllowance(null));
  };
  useEffect(loadAllowance, [address, read]);

  const active = hr.hires.filter((h) => h.status === "ACTIVE" || (h.status === "ENDED" && BigInt(h.owed) > BigInt(0)));
  const owed = active.reduce((n, h) => n + BigInt(h.owed), BigInt(0));
  const periods = hr.hires.flatMap((h) => h.periods.map((p) => ({ ...p, hire: h }))).sort((a, b) => Number(b.settledAt) - Number(a.settledAt));
  const toggle = (id: string) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconCash} tone="green" label="Hires on payroll" value={hr.hires.filter((h) => h.status === "ACTIVE").length} delta="" note="active" />
        <StatCard deltaDir="none" icon={IconCoin} tone="orange" label="Owed (unpaid)" value={fmtRwf(owed)} delta="" note="waiting for funds" />
        <StatCard deltaDir="none" icon={IconReceipt} tone="violet" label="Settled periods" value={periods.length} delta="" note="recent" />
      </div>

      <Card className="p-5">
        <CardTitle icon={IconSettings}>Pay policy per site</CardTitle>
        {hr.sites.length === 0 ? <Empty>Register a mine site first.</Empty> : (
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {hr.sites.map((s) => {
              const p = policyOf(s.id);
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span><b className="font-medium">Site #{s.id}</b> · {s.district}
                    <span className="block text-xs text-ink/60">{p ? `Payer ${shortHex(p.payer)} · ${workweek(p.workdays)} · ${p.graceDays} grace days · absence penalty ${p.absencePenaltyBps / 100}% · paid in ${p.primaryToken.toLowerCase() === USDC.address.toLowerCase() ? "USDC" : shortHex(p.primaryToken)}` : "No pay policy: pay can't be settled yet."}</span>
                  </span>
                  {isCompany && <button onClick={() => setPolicyFor(s.id)} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium">{p ? "Change policy" : "Set policy"}</button>}
                </li>
              );
            })}
          </ul>
        )}
        {payerIsMe && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-page px-4 py-3 text-sm">
            <span>This wallet pays salaries. PayrollEngine may spend <b className="font-medium">{allowance == null ? "…" : allowance > parseUnits("1000000000", 6) ? "unlimited" : `${formatUnits(allowance, 6)} USDC`}</b> of its USDC.</span>
            <button
              disabled={!!busy}
              onClick={() => void send("Allow payroll to pay salaries", { ...USDC, functionName: "approve", args: [C.payroll.address, maxUint256] }).then(loadAllowance).catch(() => {})}
              className="rounded-full bg-[#1F5B3A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Allow USDC for payroll
            </button>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <CardTitle icon={IconCash}>Settle pay</CardTitle>
        <p className="mt-1 text-sm text-ink/60">Settles every finished period of the selected hires and pays it (or records it as owed). Up to 50 hires per signature.</p>
        {active.length === 0 ? <Empty>No hires to settle.</Empty> : (
          <form
            className="mt-4 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await send(`Settle pay (${picked.size})`, { ...C.payroll, functionName: "settlePay", args: [[...picked].map(BigInt)] }).then(() => (setPicked(new Set()), refetch())).catch(() => {});
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-head"><tr>{["", "Worker", "Position", "Site", "Periods settled", "Owed", "Status"].map((h) => <th key={h} className="px-3 py-2.5 text-[13px] font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {active.map((h) => (
                    <tr key={h.id} className="border-b border-gray-100">
                      <td className="px-3 py-2.5"><input type="checkbox" checked={picked.has(h.id)} onChange={() => toggle(h.id)} disabled={!policyOf(h.site.id)} className="size-4 accent-[#1F5B3A]" /></td>
                      <td className="px-3">{workerLabel(h.workerId)}</td>
                      <td className="px-3">{h.position.title} · {fmtRwf(h.position.rate)}{h.position.basis === "DAILY" ? "/day" : "/month"}</td>
                      <td className="px-3">#{h.site.id}{!policyOf(h.site.id) && <span className="block text-xs text-danger">no pay policy</span>}</td>
                      <td className="px-3">{h.periods.length}</td>
                      <td className="px-3">{fmtRwf(h.owed)}</td>
                      <td className="px-3"><StatusBadge tone={h.status === "ACTIVE" ? "success" : "neutral"}>{h.status.charAt(0) + h.status.slice(1).toLowerCase()}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3">
              <Go busy={!!busy} disabled={!picked.size || picked.size > 50}>Sign & settle {picked.size || ""}</Go>
              <button type="button" onClick={() => setPicked(new Set(active.filter((h) => policyOf(h.site.id)).slice(0, 50).map((h) => h.id)))} className="text-xs font-medium text-[#1F5B3A] underline">Select all</button>
            </div>
          </form>
        )}
      </Card>

      <Card className="p-5">
        <CardTitle icon={IconReceipt}>Settled periods</CardTitle>
        {periods.length === 0 ? <Empty>No pay periods settled yet.</Empty> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Worker", "Period", "Worked", "Leave", "Absent", "Overtime", "Gross", "Deductions", "Net", "Settled"].map((h) => <th key={h} className="px-3 py-2.5 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {periods.slice(0, 100).map((p) => (
                  <tr key={p.id} className="border-b border-gray-100">
                    <td className="px-3 py-2.5">{workerLabel(p.hire.workerId)}</td>
                    <td className="px-3">{p.period}</td>
                    <td className="px-3">{p.worked}</td>
                    <td className="px-3">{p.paidLeave + p.excused}</td>
                    <td className="px-3">{p.unexcused}</td>
                    <td className="px-3">{p.restOvertime + p.holidayOvertime}</td>
                    <td className="px-3">{fmtRwf(p.gross)}</td>
                    <td className="px-3">{fmtRwf(BigInt(p.deductions) + BigInt(p.penalty))}</td>
                    <td className="px-3 font-medium">{fmtRwf(p.net)}</td>
                    <td className="px-3">{fmtTime(p.settledAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {policyFor && (
        <PolicyModal
          siteId={policyFor}
          current={policyOf(policyFor)}
          me={address ?? ""}
          busy={!!busy}
          onClose={() => setPolicyFor(null)}
          onSubmit={(policy) => send("Set pay policy", { ...C.payroll, functionName: "setPayPolicy", args: [BigInt(policyFor), policy] }).then(() => (setPolicyFor(null), refetch())).catch(() => {})}
        />
      )}
    </>
  );
}

type PolicyArgs = { payer: Address; workdays: number; graceDays: number; noShowAlert: number; absencePenaltyBps: number; restDayOvertimeBps: number; holidayOvertimeBps: number; primary: Address; secondary: Address };

function PolicyModal({ siteId, current, me, busy, onClose, onSubmit }: { siteId: string; current?: Policy; me: string; busy: boolean; onClose: () => void; onSubmit: (p: PolicyArgs) => void }) {
  return (
    <Modal title={`Pay policy · site #${siteId}`} subtitle="Applies to every period settled from now on. The payer must be an account of your company." onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="policy-form">{busy ? "Waiting for wallet…" : "Sign & save"}</SubmitButton></>}>
      <form
        id="policy-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const pct = (s: string) => Math.round(Number(s || 0) * 100);
          onSubmit({ payer: v.payer as Address, workdays: Number(v.workdays), graceDays: Number(v.grace), noShowAlert: Number(v.noshow), absencePenaltyBps: pct(v.penalty), restDayOvertimeBps: pct(v.rest), holidayOvertimeBps: pct(v.holiday), primary: USDC.address, secondary: zeroAddress });
        }}
      >
        <Field label="Payer wallet" className="col-span-2"><input name="payer" required defaultValue={current?.payer ?? me} pattern="^0x[0-9a-fA-F]{40}$" className={inputClass} /></Field>
        <Field label="Working days"><Select name="workdays" defaultValue={String(current?.workdays ?? 63)}>{WORKWEEKS.map(([mask, label]) => <option key={mask} value={String(mask)}>{label}</option>)}</Select></Field>
        <Field label="Grace days before settling"><input name="grace" type="number" min={0} max={7} required defaultValue={current?.graceDays ?? 2} className={inputClass} /></Field>
        <Field label="No-show alert after (absences)"><input name="noshow" type="number" min={0} max={30} required defaultValue={current?.noShowAlert ?? 3} className={inputClass} /></Field>
        <Field label="Absence penalty (% of a day)"><input name="penalty" type="number" min={0} max={100} step="0.01" required defaultValue={(current?.absencePenaltyBps ?? 0) / 100} className={inputClass} /></Field>
        <Field label="Rest-day overtime (% of a day)"><input name="rest" type="number" min={100} max={300} step="0.01" required defaultValue={(current?.restDayOvertimeBps ?? 15000) / 100} className={inputClass} /></Field>
        <Field label="Holiday overtime (% of a day)"><input name="holiday" type="number" min={100} max={300} step="0.01" required defaultValue={(current?.holidayOvertimeBps ?? 20000) / 100} className={inputClass} /></Field>
        <p className="col-span-2 text-xs text-ink/60">Salaries are paid in USDC on Base Sepolia, converted from the RWF wage at the on-chain rate.</p>
      </form>
    </Modal>
  );
}
