"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconBuildingFactory2, IconCalendarPlus, IconClipboardCheck, IconFileText, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PrimaryButton, StatusBadge } from "@/components/ui";
import { RwandaMap } from "@/components/ui/RwandaMap";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { caseTone, complianceTone, facTone, inspTone } from "@/components/compliance/common";
import { FacilityStatusModal, ScheduleInspectionModal } from "@/components/compliance/forms";
import { useStore } from "@/lib/store";
import type { FacilityStatus } from "@/lib/compliance";
import { Split } from "@/components/Split";

export function FacilityDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const f = s.facilities.find((x) => x.id === id);
  const [modal, setModal] = useState<null | "inspect" | FacilityStatus>(null);
  if (!f) return <NotFound what="Facility" id={id} back="/compliance/sites" backLabel="Sites & Facilities" />;
  const insp = s.coInspections.filter((i) => i.facilityId === f.id);
  const cases = s.cases.filter((c) => c.ref === f.id);
  const btn = "inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page";

  return (
    <>
      <DetailHeader
        back="/compliance/sites"
        backLabel="Sites & Facilities"
        title={f.name}
        badge={<StatusBadge tone={facTone[f.status]}>{f.status}</StatusBadge>}
        subtitle={`${f.type} · ${f.location} · ${f.operator}`}
        actions={
          <>
            {f.status === "Suspended" ? <button className={btn} onClick={() => setModal("Operational")}><IconPlayerPlay className="size-5" /> Clear to operate</button> : <button className={`${btn} text-danger`} onClick={() => setModal("Suspended")}><IconPlayerPause className="size-5" /> Suspend</button>}
            <PrimaryButton icon={IconCalendarPlus} onClick={() => setModal("inspect")}>Schedule inspection</PrimaryButton>
          </>
        }
      />

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="pt-5">
            <div className="px-5"><CardTitle icon={IconClipboardCheck} iconClass="text-accent">Inspections</CardTitle></div>
            <ul className="mt-3 divide-y divide-gray-100 px-5 pb-3 text-sm">
              {insp.map((i) => (
                <li key={i.id}>
                  <Link href={`/compliance/inspections/${i.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                    <span><b className="font-medium">{i.id}</b> · {i.type} · {i.completed ?? i.due}</span>
                    <span className="flex gap-2">{i.result && <StatusBadge tone={i.result === "Pass" ? "success" : "danger"}>{i.result}</StatusBadge>}<StatusBadge tone={inspTone[i.status]}>{i.status}</StatusBadge></span>
                  </Link>
                </li>
              ))}
              {insp.length === 0 && <li className="py-3"><Empty>No inspections yet.</Empty></li>}
            </ul>
          </Card>
          <Card className="pt-5">
            <div className="px-5"><CardTitle icon={IconFileText} iconClass="text-accent">Cases</CardTitle></div>
            <ul className="mt-3 divide-y divide-gray-100 px-5 pb-3 text-sm">
              {cases.map((c) => (
                <li key={c.id}>
                  <Link href={`/compliance/cases/${c.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                    <span><b className="font-medium">{c.id}</b> · {c.issue}</span>
                    <StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge>
                  </Link>
                </li>
              ))}
              {cases.length === 0 && <li className="py-3 text-ink/60">No cases on this facility.</li>}
            </ul>
          </Card>
        </div>
        <Card className="p-5">
          <CardTitle icon={IconBuildingFactory2} iconClass="text-accent">Facility</CardTitle>
          <div className="mt-4"><Facts cols={2} items={[["Type", f.type], ["Operator", f.operator], ["Licence", f.licence], ["Last audit", f.lastAudit], ["Compliance", <StatusBadge key="c" tone={complianceTone[f.compliance]}>{f.compliance}</StatusBadge>], ["Location", f.location]]} /></div>
          <RwandaMap className="mt-4" height={200} shade={false} live={false} valueLabel="Facility" sites={[{ name: f.name, district: f.location.split(",")[0], lat: f.lat, lng: f.lng, status: f.status === "Operational" ? "active" : "inactive", value: 1 }]} />
        </Card>
      </Split>

      {modal === "inspect" && <ScheduleInspectionModal facilityId={f.id} onClose={() => setModal(null)} />}
      {modal && modal !== "inspect" && <FacilityStatusModal facility={f} status={modal} onClose={() => setModal(null)} />}
    </>
  );
}
