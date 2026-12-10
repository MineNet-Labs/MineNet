"use client";

// The company's site inspector seat on-chain (SiteOperations): verify shift and
// period reports (inspectReport) and clear or hold registered lots (clearLotAtSite).
// Only wallets appointed to a site's Inspector seat can sign these.

import Link from "next/link";
import { useEffect, useState } from "react";
import { CancelButton, Card, Empty, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { EvidenceFiles, FilePicker, useMe, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, MINERALS, id, kgToGrams, mineralId } from "@/lib/chain/contracts";
import { fmtDateTime, fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import type { Hex } from "viem";

/** Sites whose Inspector seat this wallet holds; renders a notice when none. */
export function useInspectorSites() {
  const me = useMe();
  return { me, sites: (me.data?.inspectorOf ?? []).map((s) => s.id), loading: me.isLoading };
}

function NoSeat() {
  return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet holds no site Inspector seat. The company appoints its inspector to each site (Workforce → site seats).</p>;
}

/* -------------------------------------------------------------- reports */

type Report = { id: string; kind: string; status: string; periodStart: string; periodEnd: string; reportHash: string; submittedBy: string; submittedAt: string; inspectedAt: string | null; findingsHash: string | null; site: { id: string; district: string } };
const REPORT_FIELDS = "id kind status periodStart periodEnd reportHash submittedBy submittedAt inspectedAt findingsHash site { id district }";

/** Reports from the inspector's sites: verify the submitted ones, see the inspected ones. */
export function ReportReviews() {
  const { me, sites, loading } = useInspectorSites();
  const [tab, setTab] = useState<"SUBMITTED" | "DONE">("SUBMITTED");
  const [open, setOpen] = useState<Report | null>(null);
  const { data, isLoading, refetch } = useSubgraph<{ siteReports: Report[] }>(
    ["inspector-reports", sites.join()],
    `query($sites: [String!]!) { siteReports(first: 300, where: { site_in: $sites }, orderBy: submittedAt, orderDirection: desc) { ${REPORT_FIELDS} } }`,
    { sites },
    { enabled: sites.length > 0, refetchMs: 15_000 },
  );
  if (loading) return <p className="text-sm text-ink/60">Reading your seats…</p>;
  if (!sites.length) return <NoSeat />;
  const all = data?.siteReports ?? [];
  const rows = all.filter((r) => (tab === "SUBMITTED" ? r.status === "SUBMITTED" : r.status !== "SUBMITTED"));
  return (
    <Card className="pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5">
        <h2 className="text-lg font-semibold">Production reports · sites {sites.map((s) => `#${s}`).join(", ")}</h2>
        <div className="flex gap-2 text-sm">
          {(["SUBMITTED", "DONE"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 ${tab === t ? "bg-[#1F5B3A] text-white" : "border border-gray-200"}`}>{t === "SUBMITTED" ? `To inspect (${all.filter((r) => r.status === "SUBMITTED").length})` : "Inspected"}</button>
          ))}
        </div>
      </div>
      {isLoading ? <p className="px-5 py-6 text-sm text-ink/60">Reading reports…</p> : rows.length === 0 ? <div className="px-5 pb-5"><Empty>{tab === "SUBMITTED" ? "No report waiting for you." : "Nothing inspected yet."}</Empty></div> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[15px]">
            <TH cols={["Report", "Site", "Period", "Submitted by", "Status", "Report", ""]} />
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-3.5 font-medium">#{r.id}<span className="block text-xs font-normal text-ink/60">{humanize(r.kind)} report</span></td>
                  <td className="px-3 py-3.5">Site #{r.site.id}<span className="block text-xs text-ink/60">{r.site.district}</span></td>
                  <td className="px-3 py-3.5 text-sm">{fmtDateTime(r.periodStart)}<span className="block text-xs text-ink/60">to {fmtDateTime(r.periodEnd)}</span></td>
                  <td className="px-3 py-3.5 font-mono text-xs">{shortHex(r.submittedBy)}<span className="block font-sans text-ink/55">{fmtDateTime(r.submittedAt)}</span></td>
                  <td className="px-3 py-3.5"><StatusBadge tone={r.status === "ACCEPTED" ? "success" : r.status === "REJECTED" ? "danger" : "pending"}>{humanize(r.status)}</StatusBadge></td>
                  <td className="px-3 py-3.5"><EvidenceFiles anchor={r.reportHash} compact /></td>
                  <td className="px-3 py-3.5 text-right">
                    {r.status === "SUBMITTED" && r.submittedBy.toLowerCase() !== me.address?.toLowerCase() && <button onClick={() => setOpen(r)} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-sm font-medium text-white">Inspect</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="h-5" />
      {open && <InspectReportModal report={open} onClose={() => setOpen(null)} onDone={() => void refetch()} />}
    </Card>
  );
}

const mineralLabel = (h: Hex) => MINERALS.find((m) => mineralId(m).toLowerCase() === h.toLowerCase()) ?? shortHex(h);

function InspectReportModal({ report, onClose, onDone }: { report: Report; onClose: () => void; onDone: () => void }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [truthful, setTruthful] = useState("yes");
  const [outputs, setOutputs] = useState<{ mineralType: Hex; quantity: bigint }[] | null>(null);
  const shift = report.kind === "SHIFT";

  // The claimed output per mineral, as submitted on-chain.
  useEffect(() => {
    let live = true;
    read<{ mineralType: Hex; quantity: bigint }[]>({ ...C.siteOps, functionName: "reportOutputs", args: [BigInt(report.id)] })
      .then((o) => live && setOutputs([...o]))
      .catch(() => live && setOutputs([]));
    return () => {
      live = false;
    };
  }, [read, report.id]);

  return (
    <Modal title={`Inspect ${humanize(report.kind).toLowerCase()} report #${report.id}`} subtitle="A truthful report is accepted at once and its verified output counts against the site's extraction ceiling. A false report is rejected and goes back to the supervisor." width={620} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="insp-report">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="insp-report"
        className="grid gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const ok = truthful === "yes";
          if (ok && shift && outputs === null) return toast("Still reading the claimed output", "error");
          const verified = ok && shift ? (outputs ?? []).map((_, i) => kgToGrams(v[`kg${i}`] ?? "0")) : [];
          void (async () => {
            const h = await anchor("REPORT_INSPECTION", { files, data: { report: report.id, truthful: ok, findings: v.findings, verifiedGrams: verified.map(String) } });
            await send(`Inspect report #${report.id}`, { ...C.siteOps, functionName: "inspectReport", args: [BigInt(report.id), ok, verified, h] });
          })().then(() => (onClose(), onDone())).catch(() => {});
        }}
      >
        <Field label="Finding"><Select value={truthful} onChange={(e) => setTruthful(e.target.value)}><option value="yes">Truthful: matches what I verified</option><option value="no">False or unsupported: reject</option></Select></Field>
        {truthful === "yes" && shift && (
          outputs === null ? <p className="text-sm text-ink/60">Reading the claimed output…</p> : outputs.length === 0 ? <p className="text-sm text-ink/60">The report declares no output.</p> : (
            <div className="grid gap-3 sm:grid-cols-2">
              {outputs.map((o, i) => (
                <Field key={i} label={`${humanize(mineralLabel(o.mineralType))} verified (kg)`} hint={`Claimed ${fmtGrams(o.quantity.toString())}`}>
                  <input name={`kg${i}`} type="number" min="0" step="0.001" required defaultValue={Number(o.quantity) / 1000} className={inputClass} />
                </Field>
              ))}
            </div>
          )
        )}
        <Field label="Findings"><textarea name="findings" rows={3} required className={`${inputClass} h-auto py-3`} placeholder="Scale readings, bag count, tunnel checks, discrepancies…" /></Field>
        <FilePicker value={files} onChange={setFiles} docType="InspectionReport" label="Weigh tickets, photos (optional)" />
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ QC */

type QcLot = { id: string; mineralName: string | null; quantity: string; status: string; siteQc: string | null; frozen: boolean; registeredAt: string; site: { id: string } | null };

/** Registered lots at the inspector's sites: weigh, grade and clear or hold them. */
export function LotQcDesk() {
  const { sites, loading } = useInspectorSites();
  const [open, setOpen] = useState<QcLot | null>(null);
  const { data, isLoading, refetch } = useSubgraph<{ lots: QcLot[] }>(
    ["inspector-lots", sites.join()],
    `query($sites: [String!]!) { lots(first: 300, where: { site_in: $sites }, orderBy: registeredAt, orderDirection: desc) { id mineralName quantity status siteQc frozen registeredAt site { id } } }`,
    { sites },
    { enabled: sites.length > 0, refetchMs: 15_000 },
  );
  if (loading) return <p className="text-sm text-ink/60">Reading your seats…</p>;
  if (!sites.length) return <NoSeat />;
  const lots = data?.lots ?? [];
  return (
    <Card className="pt-5">
      <h2 className="px-5 text-lg font-semibold">Lots at your sites</h2>
      <p className="mt-1 px-5 text-sm text-ink/65">Re-weigh, check the grade and the bag seals. A cleared lot can be sent for independent inspection; a held lot goes to the internal auditor. You cannot clear a lot you registered yourself.</p>
      {isLoading ? <p className="px-5 py-6 text-sm text-ink/60">Reading lots…</p> : lots.length === 0 ? <div className="px-5 pb-5"><Empty>No lot registered at your sites yet.</Empty></div> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[15px]">
            <TH cols={["Lot", "Site", "Declared", "Registered", "Site QC", "Status", ""]} />
            <tbody>
              {lots.map((l) => {
                const canQc = l.status === "REGISTERED" && l.siteQc !== "CLEARED" && !l.frozen;
                return (
                  <tr key={l.id} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3.5"><Link href={`/explorer/lot/${l.id}`} className="font-medium hover:underline">Lot #{l.id}</Link><span className="block text-xs text-ink/60">{humanize(l.mineralName ?? "—")}</span></td>
                    <td className="px-3 py-3.5">{l.site ? `Site #${l.site.id}` : "—"}</td>
                    <td className="px-3 py-3.5">{fmtGrams(l.quantity)}</td>
                    <td className="px-3 py-3.5 text-sm text-ink/60">{fmtDateTime(l.registeredAt)}</td>
                    <td className="px-3 py-3.5">{l.siteQc ? <StatusBadge tone={l.siteQc === "CLEARED" ? "success" : "danger"}>{humanize(l.siteQc)}</StatusBadge> : <StatusBadge tone="pending">Waiting</StatusBadge>}</td>
                    <td className="px-3 py-3.5"><StatusBadge tone={l.frozen ? "danger" : l.status === "INSPECTED" ? "success" : "neutral"}>{l.frozen ? "Frozen" : humanize(l.status)}</StatusBadge></td>
                    <td className="px-3 py-3.5 text-right">{canQc && <button onClick={() => setOpen(l)} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-sm font-medium text-white">Record QC</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="h-5" />
      {open && <QcModal lot={open} onClose={() => setOpen(null)} onDone={() => void refetch()} />}
    </Card>
  );
}

function QcModal({ lot, onClose, onDone }: { lot: QcLot; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Modal title={`Site QC · lot #${lot.id}`} subtitle={`Declared ${fmtGrams(lot.quantity)} of ${humanize(lot.mineralName ?? "mineral")}. The scale weight and grade are recorded on the lot.`} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="qc-form">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="qc-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          const v = formValues(e);
          if (!files.length) return toast("Attach the QC report", "error");
          void (async () => {
            const h = await anchor("SITE_QC", { files, data: { lot: lot.id, kg: v.kg, gradePct: v.grade, cleared: v.result === "yes", seals: v.seals, note: v.note } });
            await send(`QC lot #${lot.id}`, { ...C.siteOps, functionName: "clearLotAtSite", args: [BigInt(lot.id), v.result === "yes", kgToGrams(v.kg), Math.round(Number(v.grade) * 100), h, id(v.where || "site")] });
          })().then(() => (onClose(), onDone())).catch(() => {});
        }}
      >
        <Field label="Result" className="sm:col-span-2"><Select name="result" defaultValue="yes"><option value="yes">Cleared: weight, grade and seals match</option><option value="no">Held: send to the internal auditor</option></Select></Field>
        <Field label="Scale weight (kg)"><input name="kg" type="number" min="0.001" step="0.001" required defaultValue={Number(lot.quantity) / 1000} className={inputClass} /></Field>
        <Field label="Measured grade (%)"><input name="grade" type="number" min="0" max="100" step="0.01" required className={inputClass} /></Field>
        <Field label="Seals checked"><input name="seals" className={inputClass} placeholder="ITSCI-NB-19300 … 19304" /></Field>
        <Field label="Where"><input name="where" className={inputClass} placeholder="Site store, scale #2" /></Field>
        <Field label="Note (optional)" className="sm:col-span-2"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} /></Field>
        <div className="sm:col-span-2"><FilePicker value={files} onChange={setFiles} docType="QcReport" label="QC report" required /></div>
      </form>
    </Modal>
  );
}
