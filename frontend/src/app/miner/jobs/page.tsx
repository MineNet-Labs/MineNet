"use client";

import { useState } from "react";
import { IconCheck, IconPlus, IconSpeakerphone, IconUserPlus, IconUsers, IconX } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { confirmAction } from "@/components/ui/Confirm";
import { FilePicker, type PickedFile } from "@/components/chain/ChainUI";
import { HrGate, useNote } from "@/components/chain/HrShell";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { C, short32 } from "@/lib/chain/contracts";
import { PAY_BASES, PAY_FREQUENCIES, WAGE_CURRENCY, fmtRwf, workerLabel, type HrHire, type HrPosition, type HrSite } from "@/lib/chain/hr";
import { fmtTime } from "@/lib/subgraph";
import { isAddress, zeroHash } from "viem";

const posTone: Record<string, BadgeTone> = { REQUESTED: "pending", APPROVED: "info", OPEN: "success", FILLED: "neutral", CLOSED: "neutral", REJECTED: "danger" };
const hireTone: Record<string, BadgeTone> = { PENDING: "pending", ACTIVE: "success", REJECTED: "danger", ENDED: "neutral" };
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** Hiring on-chain (SiteOperations): HR requests a position, the company approves it, HR advertises and submits hires, the company approves each hire. */
export default function JobsPage() {
  return (
    <>
      <PageHeader title="Jobs & hiring" subtitle="Positions, adverts and hires recorded on-chain. HR proposes; the company account approves positions and each hire." />
      <HrGate what="manage hiring">{(hr) => <Jobs sites={hr.sites} positions={hr.positions} hires={hr.hires} isCompany={hr.me.has("MINER")} />}</HrGate>
    </>
  );
}

type Dialog = { kind: "position" } | { kind: "decide"; p: HrPosition } | { kind: "advert"; p: HrPosition } | { kind: "hire"; p: HrPosition } | null;

function Jobs({ sites, positions, hires, isCompany }: { sites: HrSite[]; positions: HrPosition[]; hires: HrHire[]; isCompany: boolean }) {
  const { send, busy } = useChain();
  const note = useNote();
  const anchor = useAnchor();
  const [tab, setTab] = useState("Positions");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const close = () => (setDialog(null), setFiles([]));
  const pendingHires = hires.filter((h) => h.status === "PENDING");
  const run = (p: Promise<unknown>) => p.then(close).catch(() => {});

  const decideHire = async (h: HrHire, approve: boolean) => {
    if (!(await confirmAction({ title: approve ? "Approve hire?" : "Reject hire?", message: `${workerLabel(h.workerId)} as ${h.position.title}. Your wallet signs it.`, confirmLabel: approve ? "Approve" : "Reject", tone: approve ? undefined : "danger" }))) return;
    await send(approve ? "Approve hire" : "Reject hire", { ...C.siteOps, functionName: "decideHire", args: [BigInt(h.id), approve, zeroHash] }).catch(() => {});
  };
  const closePosition = async (p: HrPosition) => {
    if (!(await confirmAction({ title: `Close ${p.title}?`, message: "No more hires can be submitted for it.", confirmLabel: "Close position", tone: "danger" }))) return;
    await send("Close position", { ...C.siteOps, functionName: "closePosition", args: [BigInt(p.id), zeroHash] }).catch(() => {});
  };

  return (
    <>
      <div className="flex justify-end">
        <PrimaryButton icon={IconPlus} onClick={() => setDialog({ kind: "position" })} disabled={!sites.length}>Request position</PrimaryButton>
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={[{ key: "Positions", label: "Positions", count: positions.length }, { key: "Hires", label: "Hires", count: hires.length }, { key: "Waiting", label: "Hires to approve", count: pendingHires.length }]} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {tab === "Positions" ? (
            positions.length === 0 ? (
              <Empty>{sites.length ? "No positions on-chain yet. Request one for a site." : "Register a mine site first (On-chain operations)."}</Empty>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-head"><tr>{["Position", "Site", "Pay", "Headcount", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {positions.map((p) => (
                    <tr key={p.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium">{p.title}<span className="block text-xs font-normal text-ink/60">#{p.id} · {fmtTime(p.createdAt)}</span></td>
                      <td className="px-3">#{p.site.id}</td>
                      <td className="px-3">{fmtRwf(p.rate)}<span className="block text-xs text-ink/60">{p.basis === "DAILY" ? "per day" : "per month"}</span></td>
                      <td className="px-3">{p.filled}/{p.approvedHeadcount ?? p.requestedHeadcount}{p.pending ? <span className="block text-xs text-ink/60">{p.pending} pending</span> : null}</td>
                      <td className="px-3"><StatusBadge tone={posTone[p.status] ?? "neutral"}>{cap(p.status)}</StatusBadge></td>
                      <td className="px-3 text-right">
                        <span className="flex justify-end gap-2 whitespace-nowrap">
                          {p.status === "REQUESTED" && isCompany && <button onClick={() => setDialog({ kind: "decide", p })} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white">Decide</button>}
                          {p.status === "APPROVED" && <button onClick={() => setDialog({ kind: "advert", p })} className="inline-flex items-center gap-1 rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white"><IconSpeakerphone className="size-3.5" /> Advertise</button>}
                          {(p.status === "APPROVED" || p.status === "OPEN") && <button onClick={() => setDialog({ kind: "hire", p })} className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium"><IconUserPlus className="size-3.5" /> Submit hire</button>}
                          {(p.status === "APPROVED" || p.status === "OPEN") && <button disabled={!!busy} onClick={() => void closePosition(p)} className="text-xs text-ink/60 underline">Close</button>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (tab === "Hires" ? hires : pendingHires).length === 0 ? (
            <Empty>{tab === "Hires" ? "No hires submitted yet." : "No hires waiting for the company's approval."}</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Hire", "Worker", "Position", "Submitted", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {(tab === "Hires" ? hires : pendingHires).map((h) => (
                  <tr key={h.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">#{h.id}</td>
                    <td className="px-3">{workerLabel(h.workerId)}<span className="block font-mono text-xs text-ink/60">{h.worker ? `${h.worker.wallet.slice(0, 6)}…${h.worker.wallet.slice(-4)}` : ""}</span></td>
                    <td className="px-3">{h.position.title}<span className="block text-xs text-ink/60">site #{h.site.id}</span></td>
                    <td className="px-3">{fmtTime(h.submittedAt)}</td>
                    <td className="px-3"><StatusBadge tone={hireTone[h.status] ?? "neutral"}>{cap(h.status)}</StatusBadge></td>
                    <td className="px-3 text-right">
                      {h.status === "PENDING" && isCompany && (
                        <span className="flex justify-end gap-2">
                          <button disabled={!!busy} onClick={() => void decideHire(h, true)} className="inline-flex items-center gap-1 rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"><IconCheck className="size-3.5" /> Approve</button>
                          <button disabled={!!busy} onClick={() => void decideHire(h, false)} className="inline-flex items-center gap-1 text-xs text-ink/60 underline"><IconX className="size-3.5" /> Reject</button>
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
      {!isCompany && pendingHires.length > 0 && <p className="text-sm text-ink/60"><IconUsers className="mr-1 inline size-4" />{pendingHires.length} hire(s) wait for the company account to approve them.</p>}

      {dialog?.kind === "position" && (
        <Modal title="Request a position" subtitle={`Wages in ${WAGE_CURRENCY}. The company account approves it before you can hire.`} onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="pos-form">{busy ? "Waiting for wallet…" : "Sign & request"}</SubmitButton></>}>
          <form
            id="pos-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              if (new TextEncoder().encode(v.title).length > 31) return toast("Keep the title under 32 characters", "error");
              void run(
                (async () => {
                  const requirementsHash = files.length || v.requirements ? await anchor("POSITION_REQUEST", { files, data: { title: v.title, requirements: v.requirements } }) : zeroHash;
                  await send("Request position", {
                    ...C.siteOps,
                    functionName: "requestPosition",
                    args: [BigInt(v.site), { title: short32(v.title.trim().toUpperCase()), available: Number(v.available || 0), headcount: Number(v.headcount), currency: short32(WAGE_CURRENCY), basis: Number(v.basis), rate: BigInt(v.rate), onboardingCost: BigInt(v.onboarding || 0), frequency: Number(v.frequency), requirementsHash }],
                  });
                })(),
              );
            }}
          >
            <Field label="Site" className="col-span-2">
              <Select name="site" required defaultValue={sites[0]?.id}>{sites.map((s) => <option key={s.id} value={s.id}>#{s.id} · {s.district}, {s.province}</option>)}</Select>
            </Field>
            <Field label="Job title"><input name="title" required placeholder="Driller" className={inputClass} /></Field>
            <Field label="People needed"><input name="headcount" type="number" min={1} required defaultValue={1} className={inputClass} /></Field>
            <Field label="Already in this job"><input name="available" type="number" min={0} defaultValue={0} className={inputClass} /></Field>
            <Field label="Pay basis"><Select name="basis" defaultValue="0">{PAY_BASES.map((b, i) => <option key={b} value={String(i)}>{b} rate</option>)}</Select></Field>
            <Field label={`Rate (${WAGE_CURRENCY})`}><input name="rate" type="number" min={1} required className={inputClass} /></Field>
            <Field label="Paid"><Select name="frequency" defaultValue="3">{PAY_FREQUENCIES.map((f, i) => <option key={f} value={String(i)}>{f}</option>)}</Select></Field>
            <Field label={`Onboarding cost per person (${WAGE_CURRENCY})`} className="col-span-2"><input name="onboarding" type="number" min={0} defaultValue={0} className={inputClass} /></Field>
            <Field label="Requirements (IPFS)" className="col-span-2"><textarea name="requirements" rows={3} className={`${inputClass} h-auto py-3`} placeholder="Duties, qualifications, gear" /></Field>
            <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Staffing report" label="Staffing report (optional)" /></div>
          </form>
        </Modal>
      )}

      {dialog?.kind === "decide" && (
        <Modal title={`Decide: ${dialog.p.title}`} subtitle={`Requested ${dialog.p.requestedHeadcount} at ${fmtRwf(dialog.p.rate)} ${dialog.p.basis === "DAILY" ? "per day" : "per month"}. Approve 0 to reject.`} onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="decide-form">{busy ? "Waiting for wallet…" : "Sign decision"}</SubmitButton></>}>
          <form
            id="decide-form"
            className="grid gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              void run((async () => send(Number(v.approved) ? "Approve position" : "Reject position", { ...C.siteOps, functionName: "decidePosition", args: [BigInt(dialog.p.id), Number(v.approved), await note("POSITION_DECISION", v.note)] }))());
            }}
          >
            <Field label="Approved headcount"><input name="approved" type="number" min={0} max={dialog.p.requestedHeadcount} required defaultValue={dialog.p.requestedHeadcount} className={inputClass} /></Field>
            <Field label="Note (IPFS, optional)"><textarea name="note" rows={3} className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}

      {dialog?.kind === "advert" && (
        <Modal title={`Advertise: ${dialog.p.title}`} subtitle="The advert text is pinned to IPFS and its hash recorded on the position." onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="advert-form">{busy ? "Waiting for wallet…" : "Sign & open vacancy"}</SubmitButton></>}>
          <form
            id="advert-form"
            className="grid gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              const closesAt = BigInt(Math.floor(Date.parse(`${v.closes}T23:59:59Z`) / 1000));
              void run((async () => send("Open vacancy", { ...C.siteOps, functionName: "openVacancy", args: [BigInt(dialog.p.id), closesAt, await anchor("JOB_ADVERT", { data: { title: dialog.p.title, advert: v.advert }, visibility: "PUBLIC" })] }))());
            }}
          >
            <Field label="Applications close"><input name="closes" type="date" required className={inputClass} /></Field>
            <Field label="Advert (public)"><textarea name="advert" rows={5} required className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}

      {dialog?.kind === "hire" && (
        <Modal title={`Submit hire: ${dialog.p.title}`} subtitle="Use a staff code, not the person's name: the chain is public. The company account approves the hire." onClose={close} footer={<><CancelButton onClick={close} /><SubmitButton form="hire-form">{busy ? "Waiting for wallet…" : "Sign & submit"}</SubmitButton></>}>
          <form
            id="hire-form"
            className="grid gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              if (!isAddress(v.wallet)) return toast("Enter the worker's wallet address", "error");
              if (new TextEncoder().encode(v.code).length > 31) return toast("Keep the staff code under 32 characters", "error");
              void run(
                (async () => {
                  const contractHash = await anchor("EMPLOYMENT_CONTRACT", { files, data: { staffCode: v.code, position: dialog.p.id } });
                  await send("Submit hire", { ...C.siteOps, functionName: "submitHire", args: [BigInt(dialog.p.id), short32(v.code.trim()), v.wallet, contractHash] });
                })(),
              );
            }}
          >
            <Field label="Staff code"><input name="code" required placeholder="WRK-0042" className={inputClass} /></Field>
            <Field label="Worker wallet"><input name="wallet" required placeholder="0x…" pattern="^0x[0-9a-fA-F]{40}$" className={inputClass} /></Field>
            <FilePicker value={files} onChange={setFiles} docType="Employment contract" label="Signed employment contract" required />
          </form>
        </Modal>
      )}
    </>
  );
}
