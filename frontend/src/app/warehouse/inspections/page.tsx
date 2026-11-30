"use client";

import { IconCalendarEvent, IconShieldCheck } from "@tabler/icons-react";
import { Card, CardTitle, PageHeader, StatusBadge, toast } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { CRUMB } from "@/components/warehouse/common";
import { useStore } from "@/lib/store";
import { completeFinding, daysUntil } from "@/lib/warehouse";

const tone = { Scheduled: "blue", "Findings open": "pending", Closed: "success" } as const;

export default function InspectionsPage() {
  const s = useStore((x) => x);
  const open = s.whInspections.flatMap((i) => i.findings.filter((f) => !f.done).map((f) => ({ i, f })));
  return (
    <>
      <PageHeader crumb={CRUMB} title="Inspections" subtitle="Auditor visits to this warehouse. Findings become your corrective actions; the inspection closes when all are done." />
      <Card className="p-5">
        <CardTitle icon={IconShieldCheck}>Corrective actions to do ({open.length})</CardTitle>
        <ul className="mt-4 space-y-2 text-sm">
          {open.map(({ i, f }) => {
            const left = daysUntil(f.due);
            return (
              <li key={i.id + f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-page px-4 py-3">
                <span>{f.text}<span className={`block text-xs ${left < 0 ? "text-danger" : "text-ink/55"}`}>{i.id} · {i.authority} · due {f.due}{left < 0 ? ` (${-left} days late)` : ""}</span></span>
                <button onClick={async () => { if (await confirmAction({ title: "Mark this action done?", message: f.text, confirmLabel: "Mark done" })) { completeFinding(i.id, f.id); toast("Action done"); } }} className="rounded-full border border-[#1F5B3A] bg-white px-4 py-2 text-[#1F5B3A] hover:bg-primary-soft">Mark done</button>
              </li>
            );
          })}
          {open.length === 0 && <li className="rounded-2xl bg-primary-soft px-4 py-3 text-[#1F5B3A]">All corrective actions are done.</li>}
        </ul>
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">
        {s.whInspections.map((i) => (
          <Card key={i.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div><p className="font-semibold">{i.id}</p><p className="text-sm text-ink/60"><IconCalendarEvent className="mr-1 inline size-4" />{i.date} · {i.authority} · {i.inspector}</p></div>
              <StatusBadge tone={tone[i.status]}>{i.status}</StatusBadge>
            </div>
            <ul className="mt-4 space-y-1.5 text-sm">
              {i.findings.map((f) => <li key={f.id} className={f.done ? "text-ink/50 line-through" : ""}>{f.text}</li>)}
              {i.findings.length === 0 && <li className="text-ink/55">{i.status === "Scheduled" ? `In ${daysUntil(i.date)} days. Have the stock register, seals log and licences ready.` : "No findings."}</li>}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
