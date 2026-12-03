"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import Link from "next/link";
import { useState } from "react";
import { IconAlertTriangle, IconBuildingFactory2, IconBuildingWarehouse, IconCalendarEvent, IconChartBar, IconHistory, IconPick, IconPlus, IconSettings, IconShip, IconTruck } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Empty, Initials, PageHeader, StatusBadge, ViewAll } from "@/components/ui";
import { DonutLegend, GREEN, ORANGE, TH } from "@/components/widgets";
import { CRUMB, RefLink, caseTone } from "@/components/compliance/common";
import { ScheduleInspectionModal } from "@/components/compliance/forms";
import { useStore } from "@/lib/store";
import { facilityName, type CoCase } from "@/lib/compliance";
import { Split } from "@/components/Split";

const STAGES: { key: CoCase["stage"]; icon: typeof IconPick; label: string }[] = [
  { key: "Mining Origin", icon: IconPick, label: "Mining Origin" },
  { key: "Transport", icon: IconTruck, label: "Transport" },
  { key: "Receiving", icon: IconBuildingWarehouse, label: "Receiving" },
  { key: "Processing", icon: IconSettings, label: "Processing" },
  { key: "Export", icon: IconShip, label: "Export" },
];

function ComplianceOverview() {
  const s = useStore((x) => x);
  const [open, setOpen] = useState(false);
  const openCases = s.cases.filter((c) => c.status !== "Closed" && c.status !== "Resolved");
  const counts: Record<CoCase["stage"], number> = {
    "Mining Origin": s.lots.length + s.stock.length,
    Transport: s.shipments.length,
    Receiving: s.shipments.filter((x) => x.status === "Delivered" || x.status === "Discrepancy").length,
    Processing: s.batches.length + s.refinery.length,
    Export: s.declarations.length,
  };
  const pct = (stage: CoCase["stage"]) => Math.round((1 - openCases.filter((c) => c.stage === stage).length / Math.max(1, counts[stage])) * 100);
  const reviewed = s.cases.length - openCases.length + s.verifications.filter((v) => v.status === "Approved" || v.status === "Rejected").length;
  const total = s.cases.length + s.verifications.length;
  const overdue = s.coInspections.filter((i) => i.status === "Overdue").length;
  const next = s.coInspections.filter((i) => i.status === "Scheduled" || i.status === "Pending").sort((a, b) => Date.parse(a.due) - Date.parse(b.due)).slice(0, 3);
  const decisions = s.coActivity.filter((a) => a.area === "case" || a.area === "verification").slice(0, 3);
  const risk = (n: number) => (n >= 2 ? { label: "High Risk", tone: "danger" as const } : n === 1 ? { label: "Moderate", tone: "pending" as const } : { label: "Low Risk", tone: "success" as const });
  const signals = [
    { label: "Operational", icon: IconBuildingFactory2, n: s.facilities.filter((f) => f.compliance !== "Compliant").length - 1 },
    { label: "Logistics", icon: IconTruck, n: s.shipments.filter((x) => x.status === "Delayed" || x.status === "Discrepancy").length },
    { label: "Processing", icon: IconSettings, n: s.batches.filter((b) => b.status === "Rejected").length - 1 },
    { label: "Export", icon: IconShip, n: s.declarations.filter((d) => d.status === "Requires Action").length - 1 },
  ];

  return (
    <>
      <PageHeader crumb={CRUMB} title="Compliance & Oversight" subtitle="Review operations, resolve exceptions and maintain mineral-chain integrity." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-[#1F5B3A] bg-white px-5 py-2.5 text-sm font-semibold text-[#1F5B3A] hover:bg-primary-soft"><IconPlus className="size-[18px]" /> Create Inspection</button></>} />

      <Card className="flex flex-wrap items-center justify-between gap-5 p-5">
        {STAGES.map((st, i) => (
          <div key={st.key} className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-[#1F5B3A]"><st.icon className="size-6" /></span>
            <span>
              <span className="block text-sm">{st.label}</span>
              <b className="block text-2xl font-semibold">{counts[st.key]}</b>
              <span className="flex items-center gap-1 text-xs text-[#1F5B3A]"><i className="size-1.5 rounded-full bg-current" />Compliant: {pct(st.key)}%</span>
            </span>
            {i < STAGES.length - 1 && <span className="ml-3 hidden text-ink/30 xl:block">→</span>}
          </div>
        ))}
      </Card>

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="pt-5">
            <div className="px-5"><CardTitle icon={IconAlertTriangle} iconClass="text-accent" action={<ViewAll href="/compliance/cases" />}>Priority Review Queue</CardTitle></div>
            <div className="mt-4 px-2 pb-4">
              {openCases.length === 0 ? (
                <Empty>No open cases.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <TH cols={["Case / Record", "Issue", "Responsible", "Age", "Status", "Action"]} />
                  <tbody>
                    {openCases.slice(0, 5).map((c) => (
                      <tr key={c.id} className="border-b border-gray-100 last:border-0">
                        <td className="border-l-4 border-accent px-3 py-3"><RefLink id={c.ref} /><span className="block text-xs text-ink/60">{c.id}</span></td>
                        <td className="px-3">{c.issue}</td>
                        <td className="px-3">{c.responsible}</td>
                        <td className="px-3 text-ink/70">{c.age}</td>
                        <td className="px-3"><StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge></td>
                        <td className="px-3"><Link href={`/compliance/cases/${c.id}`} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-page">{c.status === "Escalated" ? "Investigate" : "Review"}</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <CardTitle icon={IconHistory} iconClass="text-accent" action={<ViewAll href="/compliance/cases?tab=Closed" />}>Recent Decisions</CardTitle>
            <ul className="mt-4 space-y-3 text-sm">
              {decisions.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3">
                  <span className="w-36 text-ink/60">{d.date}</span>
                  <Initials name={d.actor} className="size-7 text-[10px]" />
                  <span className="min-w-[160px] flex-1"><b className="font-medium">{d.actor}</b> · {d.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconChartBar} iconClass="text-[#1F5B3A]">Compliance Pulse</CardTitle>
            <DonutLegend center={`${Math.round((reviewed / Math.max(1, total)) * 100)}%`} sub="Reviewed" segments={[{ label: "Reviewed", value: reviewed, color: GREEN }, { label: "Open cases", value: openCases.length, color: ORANGE }, { label: "Overdue inspections", value: overdue, color: "#DC2626" }]} />
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconCalendarEvent} iconClass="text-accent" action={<ViewAll href="/compliance/inspections?tab=Calendar" label="View Calendar" />}>Next Inspections</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {next.map((i) => (
                <li key={i.id}>
                  <Link href={`/compliance/inspections/${i.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-[#1F5B3A]">
                    <span className="w-24 text-ink/60">{i.due}</span>
                    <span className="flex-1">{facilityName(s, i.facilityId)}</span>
                    <StatusBadge tone="success">{i.status}</StatusBadge>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconAlertTriangle} iconClass="text-accent" action={<ViewAll href="/compliance/cases" label="View Details" />}>Risk Signals</CardTitle>
            <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm sm:grid-cols-4 xl:grid-cols-2">
              {signals.map((r) => {
                const k = risk(Math.max(0, r.n));
                return (
                  <div key={r.label}>
                    <r.icon className="mx-auto size-6 text-accent" />
                    <p className="mt-1">{r.label}</p>
                    <span className="mt-1 inline-block"><StatusBadge tone={k.tone} dot={false}>{k.label}</StatusBadge></span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </Split>

      {open && <ScheduleInspectionModal onClose={() => setOpen(false)} />}
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="compliance">
      <ComplianceOverview />
    </FirstTimeGate>
  );
}
