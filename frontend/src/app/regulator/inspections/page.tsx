"use client";

import { useCallback, useState } from "react";
import { IconArrowLeft, IconChecklist, IconDeviceFloppy, IconGavel, IconSend } from "@tabler/icons-react";
import { Card, CardTitle, Empty, Field, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { TH } from "@/components/widgets";
import { CRUMB, fieldTone, siteNameOf, useRegulator } from "@/components/regulator/common";
import { EnforcementModal } from "@/components/regulator/EnforcementModal";
import { ChainGate } from "@/components/chain/ChainUI";
import { SiteDesk } from "@/components/chain/RegulatorDesk";
import { CHECKLIST, fmtDate, fmtWhen, isSenior, nowMs, saveInspection, type ChecklistAnswer, type FieldInspection } from "@/lib/regulator";
import { getState } from "@/lib/store";
import { shortHash } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

const ANSWERS: { v: ChecklistAnswer; label: string; on: string }[] = [
  { v: "pass", label: "Pass", on: "border-[#1F5B3A] bg-primary-soft text-[#1F5B3A]" },
  { v: "fail", label: "Fail", on: "border-danger bg-danger-soft text-danger" },
  { v: "na", label: "N/A", on: "border-gray-400 bg-gray-100 text-ink/70" },
];
const ALL_ITEMS = CHECKLIST.flatMap((s) => s.items);

export default function FieldInspectionsPage() {
  const { state, inspections } = useRegulator();
  const [tab, setTab] = useState("open");
  const [openId, setOpenId] = useState<string | null>(null);
  useQueryParam("id", useCallback((v: string) => setOpenId(v.toUpperCase()), []));
  const open = inspections.find((i) => i.id === openId);
  const rows = inspections.filter((i) => (tab === "open" ? i.status !== "Completed" : i.status === "Completed")).sort((a, b) => (tab === "open" ? a.due - b.due : b.due - a.due));

  if (open) return <InspectionForm key={open.id} fi={open} onBack={() => setOpenId(null)} />;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Field Inspections & Compliance Audits" subtitle="Conduct and log on-site inspections with the statutory checklist: underground and pit safety, environmental compliance and enforcement." />
      <ChainGate what="record safety inspections">
        <SiteDesk
          title="Sites awaiting a safety re-inspection"
          empty="No dormant or suspended site needs a re-inspection."
          filter={(s) => s.status === "DORMANT" || s.status === "SUSPENDED"}
          actions={["safety"]}
          note="A dormant or suspended site resumes only after a passing physical re-inspection signed on-chain (MineSiteRegistry.inspectSafety). You cannot inspect your own company's site."
        />
      </ChainGate>
      <Card className="pt-5">
        <div className="border-b border-gray-200 px-5">
          <Tabs items={[{ key: "open", label: `To conduct (${inspections.filter((i) => i.status !== "Completed").length})` }, { key: "done", label: "Filed reports" }]} value={tab} onChange={setTab} />
        </div>
        <div className="overflow-x-auto">
          {rows.length === 0 ? (
            <Empty>Nothing here.</Empty>
          ) : (
            <table className="w-full min-w-[860px] text-left text-[15px]">
              <TH cols={["Inspection", "Site", "Type", "Visit", "Findings", "Status", ""]} />
              <tbody>
                {rows.map((i) => {
                  const fails = Object.values(i.answers).filter((a) => a === "fail").length;
                  const late = i.status !== "Completed" && i.due < nowMs();
                  return (
                    <tr key={i.id} onClick={() => setOpenId(i.id)} className="cursor-pointer border-t border-gray-100 hover:bg-page/60">
                      <td className="px-3 py-3.5 font-medium">{i.id}<span className="block text-xs font-normal text-ink/60">{i.inspector}</span></td>
                      <td className="px-3 py-3.5">{siteNameOf(state.sites, i.siteId)}</td>
                      <td className="px-3 py-3.5">{i.type}<span className="block text-xs text-ink/60">{i.announced ? "Announced" : "Unannounced"}</span></td>
                      <td className={`px-3 py-3.5 text-sm ${late ? "font-medium text-danger" : ""}`}>{fmtDate(i.due)}<span className="block text-xs">{late ? "overdue" : fmtWhen(i.due)}</span></td>
                      <td className="px-3 py-3.5">{Object.keys(i.answers).length ? fails ? <StatusBadge tone="danger">{fails} failed</StatusBadge> : <StatusBadge tone="success">Compliant</StatusBadge> : <span className="text-sm text-ink/50">—</span>}</td>
                      <td className="px-3 py-3.5"><StatusBadge tone={fieldTone[i.status]}>{i.status}</StatusBadge></td>
                      <td className="px-3 py-3.5 text-right"><button className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-white">{i.status === "Completed" ? "View report" : "Open checklist"}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="h-5" />
      </Card>
    </>
  );
}

function InspectionForm({ fi, onBack }: { fi: FieldInspection; onBack: () => void }) {
  const { state } = useRegulator();
  const site = siteNameOf(state.sites, fi.siteId);
  const senior = isSenior(state);
  const done = fi.status === "Completed";
  // Senior regulators review reports; only field inspectors conduct the visit and fill the checklist.
  const locked = done || senior;
  const [answers, setAnswers] = useState<Record<string, ChecklistAnswer>>(fi.answers);
  const [readings, setReadings] = useState(fi.readings);
  const [notes, setNotes] = useState(fi.notes);
  const [enforce, setEnforce] = useState(false);
  const failed = ALL_ITEMS.filter((i) => answers[i.id] === "fail");
  const answered = ALL_ITEMS.filter((i) => answers[i.id]).length;
  const gasHigh = (readings.gasPpm ?? 0) > 25 || (readings.o2Pct ?? 21) < 19.5;
  const phBad = readings.dischargePh !== undefined && (readings.dischargePh < 6 || readings.dischargePh > 9);

  return (
    <>
      <div className="pl-2">
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium shadow-sm hover:bg-page"><IconArrowLeft className="size-5" /> Field inspections</button>
        <h1 className="flex flex-wrap items-center gap-3">{site} <StatusBadge tone={fieldTone[fi.status]}>{fi.status}</StatusBadge></h1>
        <p className="mt-1 text-[17px] text-ink/80">{fi.id} · {fi.type} · {fi.announced ? "announced" : "unannounced"} · {fmtDate(fi.due)} · {fi.inspector}</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {CHECKLIST.map((sec) => (
            <Card key={sec.section} className="p-5">
              <CardTitle icon={IconChecklist} iconClass="text-[#1F5B3A]">{sec.section}</CardTitle>
              <ul className="mt-4 divide-y divide-gray-100">
                {sec.items.map((it) => (
                  <li key={it.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[15px]">{it.label}</span>
                    <span className="flex gap-1.5" role="radiogroup" aria-label={it.label}>
                      {ANSWERS.map((a) => (
                        <button
                          key={a.v}
                          role="radio"
                          aria-checked={answers[it.id] === a.v}
                          disabled={locked}
                          onClick={() => setAnswers((x) => ({ ...x, [it.id]: a.v }))}
                          className={`rounded-full border px-3.5 py-1.5 text-sm ${answers[it.id] === a.v ? a.on : "border-gray-200 text-ink/70 hover:bg-page"} disabled:cursor-default`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle>Measurements</CardTitle>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Field label="CO (ppm)"><input type="number" disabled={locked} value={readings.gasPpm ?? ""} onChange={(e) => setReadings((r) => ({ ...r, gasPpm: e.target.value === "" ? undefined : Number(e.target.value) }))} className={inputClass} /></Field>
              <Field label="O₂ (%)"><input type="number" step="0.1" disabled={locked} value={readings.o2Pct ?? ""} onChange={(e) => setReadings((r) => ({ ...r, o2Pct: e.target.value === "" ? undefined : Number(e.target.value) }))} className={inputClass} /></Field>
              <Field label="Discharge pH"><input type="number" step="0.1" disabled={locked} value={readings.dischargePh ?? ""} onChange={(e) => setReadings((r) => ({ ...r, dischargePh: e.target.value === "" ? undefined : Number(e.target.value) }))} className={inputClass} /></Field>
            </div>
            {(gasHigh || phBad) && <p className="mt-3 text-sm text-danger">{gasHigh && "Gas outside limits (CO > 25 ppm or O₂ < 19.5%). "}{phBad && "Discharge pH outside 6–9."}</p>}
            <Field label="Notes" className="mt-4"><textarea rows={4} disabled={locked} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClass} h-auto py-3`} placeholder="Observations, photos taken, people interviewed" /></Field>
          </Card>

          <Card className="space-y-3 p-5 text-sm">
            <p className="flex justify-between"><span className="text-ink/65">Answered</span><b className="font-medium">{answered} / {ALL_ITEMS.length}</b></p>
            <p className="flex justify-between"><span className="text-ink/65">Failed items</span><b className={`font-medium ${failed.length ? "text-danger" : ""}`}>{failed.length}</b></p>
            {fi.reportHash && <p className="flex justify-between"><span className="text-ink/65">Report hash</span><span className="font-mono text-xs">{shortHash(fi.reportHash)}</span></p>}
            {!done && senior && <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/70">Read-only: the field inspector conducts this visit and saves the checklist. You review the report once it is submitted.</p>}
            {!done && !senior && (
              <div className="flex flex-col gap-2 pt-2">
                <button onClick={() => (saveInspection(fi.id, answers, readings, notes, false), toast("Draft saved"))} className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 px-5 py-2.5 font-medium hover:bg-page"><IconDeviceFloppy className="size-4" /> Save draft</button>
                <button
                  disabled={answered < ALL_ITEMS.length}
                  onClick={() => {
                    saveInspection(fi.id, answers, readings, notes, true);
                    const stage = getState().fieldInspections.find((x) => x.id === fi.id)?.report?.stage;
                    toast(stage === "Submitted" ? `Report ${fi.id} locked and anchored; severe findings sent to senior review` : `Report ${fi.id} locked, anchored and published`);
                    if (failed.length || gasHigh || phBad) setEnforce(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 font-medium text-white hover:bg-primary disabled:opacity-40"
                >
                  <IconSend className="size-4" /> File inspection report
                </button>
                {answered < ALL_ITEMS.length && <p className="text-xs text-ink/55">Answer every item to file the report.</p>}
              </div>
            )}
            <button onClick={() => setEnforce(true)} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-danger px-5 py-2.5 font-medium text-danger hover:bg-danger-soft"><IconGavel className="size-4" /> Enforcement action</button>
          </Card>
        </div>
      </div>

      {enforce && (
        <EnforcementModal
          siteId={fi.siteId}
          siteName={site}
          inspectionId={fi.id}
          finding={[...failed.map((f) => `Failed: ${f.label}.`), gasHigh ? `Gas reading CO ${readings.gasPpm ?? "?"} ppm / O₂ ${readings.o2Pct ?? "?"}%.` : "", phBad ? `Discharge pH ${readings.dischargePh}.` : ""].filter(Boolean).join(" ")}
          initial={gasHigh ? "Provisional suspension" : "Compliance directive"}
          onClose={() => setEnforce(false)}
        />
      )}
    </>
  );
}
