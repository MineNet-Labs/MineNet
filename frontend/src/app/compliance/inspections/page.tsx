"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconAlertCircle, IconCalendar, IconCalendarEvent, IconChartBar, IconCircleCheck, IconClipboardCheck, IconClock, IconEye, IconMapPin, IconPlayerPlay, IconPlus, IconShieldCheck } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, DateRange, Empty, Field, Modal, PageHeader, Pagination, PrimaryButton, RowMenu, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast, usePaged } from "@/components/ui";
import { RwandaMap } from "@/components/ui/RwandaMap";
import { ShareBars, TH } from "@/components/widgets";
import { CRUMB, CoActivityCard, Pri, inspTone } from "@/components/compliance/common";
import { CompleteInspectionModal, ScheduleInspectionModal } from "@/components/compliance/forms";
import { fmtInputDate } from "@/lib/domain";
import { useStore } from "@/lib/store";
import { facilityName, setInspection, type CoInspection } from "@/lib/compliance";
import { Split } from "@/components/Split";

const TABS = [
  { key: "Inspection Queue", icon: IconClipboardCheck },
  { key: "Completed", icon: IconCircleCheck },
  { key: "Calendar", icon: IconCalendar },
  { key: "Reports", icon: IconChartBar },
];

export default function InspectionQueuePage() {
  const router = useRouter();
  const q = useSearchParams();
  const s = useStore((x) => x);
  const all = s.coInspections;
  const [tab, setTab] = useState(TABS.some((t) => t.key === q.get("tab")) ? q.get("tab")! : "Inspection Queue");
  const [modal, setModal] = useState<null | "new" | { result: CoInspection } | { move: CoInspection }>(null);
  const open = all.filter((i) => i.status !== "Completed").sort((a, b) => Date.parse(a.due) - Date.parse(b.due));
  const done = all.filter((i) => i.status === "Completed");
  const rows = tab === "Completed" ? done : open;
  const { rows: page, pager } = usePaged(rows, 8);
  const n = (st: CoInspection["status"]) => all.filter((i) => i.status === st).length;
  const loc = (i: CoInspection) => s.facilities.find((f) => f.id === i.facilityId)?.location ?? "—";
  const byDate = [...new Set(open.map((i) => i.due))].map((d) => ({ d, items: open.filter((i) => i.due === d) }));
  const mapSites = s.facilities.filter((f) => open.some((i) => i.facilityId === f.id)).map((f) => ({ name: f.name, district: f.location.split(",")[0], lat: f.lat, lng: f.lng, status: open.some((i) => i.facilityId === f.id && i.status === "Overdue") ? ("inactive" as const) : ("active" as const), value: open.filter((i) => i.facilityId === f.id).length }));

  return (
    <>
      <PageHeader crumb={CRUMB} title="Inspection Queue" subtitle="Manage scheduled and ad-hoc inspections across the mineral lifecycle." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><PrimaryButton icon={IconPlus} onClick={() => setModal("new")}>Schedule Inspection</PrimaryButton></>} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconCalendarEvent} tone="green" label="Scheduled Inspections" value={n("Scheduled")} delta="+8%" note="vs last month" spark={[3, 4, 3, 5, 4, 6, 7]} />
        <StatCard icon={IconAlertCircle} tone="orange" label="Pending Inspections" value={n("Pending") + n("In Progress")} delta="+2%" note="vs last month" spark={[2, 3, 3, 4, 3, 5, 5]} />
        <StatCard icon={IconCircleCheck} tone="green" label="Completed This Month" value={done.length} delta="+12%" note="vs last month" spark={[3, 4, 5, 5, 6, 6, 7]} />
        <StatCard icon={IconClock} tone="gray" label="Overdue Inspections" value={n("Overdue")} delta="+1%" note="vs last month" spark={[1, 2, 2, 3, 2, 3, 3]} />
      </div>

      <Split cols="xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Card className="pt-3">
            <div className="flex flex-wrap gap-2 border-b border-gray-100 px-5">
              {TABS.map((t) => (
                <button key={t.key} onClick={() => setTab(t.key)} className={`-mb-px flex items-center gap-2 border-b-2 px-2 py-3 text-[15px] ${tab === t.key ? "border-accent font-medium text-accent" : "border-transparent text-ink/80 hover:text-ink"}`}>
                  <t.icon className="size-5" /> {t.key}
                </button>
              ))}
            </div>

            {(tab === "Inspection Queue" || tab === "Completed") && (
              <>
                <div className="px-2 pt-4">
                  {page.length === 0 ? (
                    <Empty>No inspections here.</Empty>
                  ) : (
                    <table className="w-full text-left text-sm">
                      <TH cols={tab === "Completed" ? ["Inspection ID", "Type", "Target", "Completed", "Inspector", "Result", ""] : ["Inspection ID", "Type", "Target", "Location", "Due Date", "Priority", "Status", "Actions"]} />
                      <tbody>
                        {page.map((i) => (
                          <tr key={i.id} className="border-b border-gray-100 last:border-0">
                            <td className="px-3 py-3 font-medium"><Link href={`/compliance/inspections/${i.id}`} className="hover:text-[#1F5B3A] hover:underline">{i.id}</Link></td>
                            <td className="px-3"><StatusBadge tone="blue" dot={false}>{i.type}</StatusBadge></td>
                            <td className="px-3">{facilityName(s, i.facilityId)}</td>
                            {tab === "Completed" ? (
                              <>
                                <td className="px-3 text-ink/70">{i.completed}</td>
                                <td className="px-3">{i.inspector}</td>
                                <td className="px-3"><StatusBadge tone={i.result === "Pass" ? "success" : "danger"}>{i.result}</StatusBadge></td>
                                <td className="px-3 text-right"><Link href={`/compliance/inspections/${i.id}`} className="text-xs font-medium text-accent hover:underline">Open</Link></td>
                              </>
                            ) : (
                              <>
                                <td className="px-3"><span className="flex items-center gap-1"><IconMapPin className="size-4 text-ink/50" />{loc(i)}</span></td>
                                <td className="px-3">{i.due}</td>
                                <td className="px-3"><Pri p={i.priority} /></td>
                                <td className="px-3"><StatusBadge tone={inspTone[i.status]}>{i.status}</StatusBadge></td>
                                <td className="px-3 text-right">
                                  <RowMenu
                                    items={[
                                      { label: "Open", icon: IconEye, onClick: () => router.push(`/compliance/inspections/${i.id}`) },
                                      ...(i.status !== "In Progress" ? [{ label: "Start inspection", icon: IconPlayerPlay, onClick: () => (setInspection(i, { status: "In Progress" }, `Inspection ${i.id} started at ${facilityName(s, i.facilityId)}`), toast(`${i.id} started`)) }] : []),
                                      { label: "Record result", icon: IconShieldCheck, onClick: () => setModal({ result: i }) },
                                      { label: "Reschedule", icon: IconCalendar, onClick: () => setModal({ move: i }) },
                                    ]}
                                  />
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <Pagination {...pager} noun="inspections" />
              </>
            )}

            {tab === "Calendar" && (
              <ul className="space-y-4 p-5">
                {byDate.map(({ d, items }) => (
                  <li key={d}>
                    <p className="text-sm font-semibold">{d}</p>
                    <ul className="mt-2 space-y-2">
                      {items.map((i) => (
                        <li key={i.id}>
                          <Link href={`/compliance/inspections/${i.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-page px-3 py-2.5 text-sm hover:bg-primary-soft">
                            <span><b className="font-medium">{i.time}</b> · {i.type} · {facilityName(s, i.facilityId)}</span>
                            <span className="flex gap-2"><Pri p={i.priority} /><StatusBadge tone={inspTone[i.status]}>{i.status}</StatusBadge></span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
                {byDate.length === 0 && <Empty>Nothing scheduled.</Empty>}
              </ul>
            )}

            {tab === "Reports" && (
              <div className="grid gap-5 p-5 md:grid-cols-2">
                <div>
                  <p className="font-medium">Inspections by type</p>
                  <ShareBars rows={[...new Set(all.map((i) => i.type))].map((t) => ({ label: t, value: all.filter((i) => i.type === t).length })).sort((a, b) => b.value - a.value)} />
                </div>
                <div>
                  <p className="font-medium">Results</p>
                  <p className="mt-4 text-4xl font-semibold">{done.length ? Math.round((done.filter((i) => i.result === "Pass").length / done.length) * 100) : 0}%</p>
                  <p className="text-sm text-ink/70">pass rate on {done.length} completed inspections</p>
                  <Link href="/compliance/reports/compliance" className="mt-4 inline-block text-sm font-medium text-accent hover:underline">Open Compliance Report →</Link>
                </div>
              </div>
            )}
          </Card>
          <CoActivityCard area="inspection" title="Recent Inspection Activity" />
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconMapPin} iconClass="text-[#1F5B3A]">Inspection Sites</CardTitle>
            <RwandaMap className="mt-4" height={220} valueLabel="Inspections" shade={false} live={false} sites={mapSites} />
            <ul className="mt-3 flex flex-wrap gap-4 text-sm">
              <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-[#1F5B3A]" />Scheduled ({n("Scheduled")})</li>
              <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-accent" />Pending ({n("Pending")})</li>
              <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-danger" />Overdue ({n("Overdue")})</li>
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconCalendarEvent} iconClass="text-[#1F5B3A]" action={<button onClick={() => setTab("Calendar")} className="text-[15px] text-accent hover:underline">View Calendar →</button>}>Upcoming Inspections</CardTitle>
            <ul className="mt-4 space-y-3 border-l-2 border-gray-100 pl-4 text-sm">
              {open.slice(0, 5).map((i) => (
                <li key={i.id} className="relative flex items-center justify-between gap-3">
                  <i className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-[#1F5B3A]" />
                  <Link href={`/compliance/inspections/${i.id}`} className="hover:text-[#1F5B3A]"><b className="block font-medium">{i.due} – {i.time}</b>{facilityName(s, i.facilityId)}</Link>
                  <Pri p={i.priority} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Split>

      {modal === "new" && <ScheduleInspectionModal onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && "result" in modal && <CompleteInspectionModal inspection={modal.result} onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && "move" in modal && (
        <Modal title={`Reschedule ${modal.move.id}`} subtitle={`Currently ${modal.move.due} at ${modal.move.time}.`} onClose={() => setModal(null)} footer={<><CancelButton onClick={() => setModal(null)} /><SubmitButton form="move-form">Reschedule</SubmitButton></>}>
          <form
            id="move-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              const due = fmtInputDate(v.date);
              setInspection(modal.move, { due, time: v.time, status: "Scheduled" }, `Inspection ${modal.move.id} rescheduled for ${due} at ${facilityName(s, modal.move.facilityId)}`);
              toast(`${modal.move.id} moved to ${due}`);
              setModal(null);
            }}
          >
            <Field label="New date"><input name="date" type="date" required className={inputClass} /></Field>
            <Field label="Time"><input name="time" type="time" required defaultValue={modal.move.time} className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}

