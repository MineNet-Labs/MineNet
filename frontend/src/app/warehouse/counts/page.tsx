"use client";

import { useState } from "react";
import { IconCalendarPlus, IconClipboardCheck } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { CRUMB, StatusBadge, countTone, permHint, useCan } from "@/components/warehouse/common";
import { getState, useStore } from "@/lib/store";
import { approveCount, attempt, countSheet, kgFmt, recordCount, scheduleCount, type WhCount } from "@/lib/warehouse";

export default function CountsPage() {
  const s = useStore((x) => x);
  const canCount = useCan("count");
  const canApprove = useCan("approveCount");
  const [modal, setModal] = useState<null | "new" | WhCount>(null);
  const [bays, setBays] = useState<string[]>([]);
  return (
    <>
      <PageHeader crumb={CRUMB} title="Stock Counts" subtitle="Scheduled full counts and spot checks. Any difference from the records opens a case and holds the lot."
        actions={<PrimaryButton icon={IconCalendarPlus} disabled={!canCount} title={!canCount ? permHint("count") : undefined} onClick={() => (setBays([]), setModal("new"))}>Schedule a count</PrimaryButton>} />
      <div className="grid gap-5 lg:grid-cols-2">
        {s.whCounts.map((c) => {
          const variances = c.lines.filter((l) => l.counted !== undefined && l.counted !== l.expected);
          return (
            <Card key={c.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-lg font-semibold">{c.kind} · {c.id}</p><p className="text-sm text-ink/60">{c.date} · bays {c.bays.join(", ")}</p></div>
                <StatusBadge tone={countTone[c.status]}>{c.status}</StatusBadge>
              </div>
              {c.lines.length > 0 && (
                <ul className="mt-4 space-y-1 text-sm">
                  {c.lines.map((l) => <li key={l.lotId} className="flex justify-between"><span>{l.lotId}</span><span className={l.counted !== l.expected ? "font-medium text-danger" : "text-ink/70"}>{kgFmt(l.counted ?? 0)} / {kgFmt(l.expected)}</span></li>)}
                </ul>
              )}
              <p className="mt-3 text-xs text-ink/55">{c.countedBy ? `Counted by ${c.countedBy}` : "Not counted yet"}{c.approvedBy ? ` · signed off by ${c.approvedBy}` : ""}{c.status !== "Scheduled" ? ` · ${variances.length} variance${variances.length === 1 ? "" : "s"}` : ""}</p>
              <div className="mt-auto flex gap-2 pt-4">
                {c.status === "Scheduled" && <PrimaryButton icon={IconClipboardCheck} disabled={!canCount} onClick={() => setModal(c)}>Record count</PrimaryButton>}
                {c.status === "Counted" && <PrimaryButton disabled={!canApprove} title={!canApprove ? permHint("approveCount") : undefined} onClick={() => { const e = attempt(() => approveCount(c.id)); if (e) toast(e, "error"); else toast("Count signed off"); }}>Sign off</PrimaryButton>}
              </div>
            </Card>
          );
        })}
        {s.whCounts.length === 0 && <Card><Empty>No counts yet.</Empty></Card>}
      </div>

      {modal === "new" && (
        <Modal title="Schedule a count" subtitle="The system lists every lot in the chosen bays on the count sheet." onClose={() => setModal(null)} footer={<><CancelButton onClick={() => setModal(null)} /><SubmitButton form="sched">Schedule</SubmitButton></>}>
          <form id="sched" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            const d = new Date(v.date);
            const label = d.toLocaleString("en-US", { month: "short", day: "2-digit", year: "numeric" });
            const err = attempt(() => scheduleCount(v.kind as WhCount["kind"], label, bays));
            if (err) return toast(err, "error");
            toast("Count scheduled");
            setModal(null);
          }}>
            <Field label="Type"><Select name="kind" defaultValue="Spot check"><option>Spot check</option><option>Full count</option></Select></Field>
            <Field label="Date"><input name="date" type="date" required className={inputClass} /></Field>
            <div>
              <p className="mb-2 text-label">Bays</p>
              <div className="flex flex-wrap gap-2">
                {s.whBays.map((b) => (
                  <button type="button" key={b.id} onClick={() => setBays((x) => (x.includes(b.id) ? x.filter((y) => y !== b.id) : [...x, b.id]))}
                    className={`rounded-full border px-4 py-1.5 text-sm ${bays.includes(b.id) ? "border-[#1F5B3A] bg-primary-soft font-medium text-[#1F5B3A]" : "border-gray-200"}`}>{b.id}</button>
                ))}
                <button type="button" onClick={() => setBays(s.whBays.map((b) => b.id))} className="rounded-full px-3 py-1.5 text-sm text-[#1F5B3A]">All</button>
              </div>
            </div>
          </form>
        </Modal>
      )}
      {modal && typeof modal === "object" && (
        <Modal title={`Record ${modal.id}`} subtitle="Enter what you counted. Differences open cases automatically." onClose={() => setModal(null)} footer={<><CancelButton onClick={() => setModal(null)} /><SubmitButton form="rec">Save count</SubmitButton></>}>
          <form id="rec" className="grid gap-3" onSubmit={(e) => {
            const v = formValues(e);
            const counted = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)]));
            const err = attempt(() => recordCount(modal.id, counted));
            if (err) return toast(err, "error");
            toast("Count recorded");
            setModal(null);
          }}>
            {countSheet(getState(), modal.bays).map((l) => (
              <Field key={l.lotId} label={`${l.lotId} (records: ${kgFmt(l.expected)})`}><input name={l.lotId} required inputMode="decimal" className={inputClass} /></Field>
            ))}
            {countSheet(getState(), modal.bays).length === 0 && <p className="text-sm text-ink/60">These bays are empty; saving records an empty count.</p>}
          </form>
        </Modal>
      )}
    </>
  );
}
