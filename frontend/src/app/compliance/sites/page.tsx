"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconBuildingCommunity, IconBuildingFactory2, IconCalendarPlus, IconChartPie, IconCircleCheck, IconEye, IconMapPin, IconPlayerPause, IconPlayerPlay, IconPlus, IconShieldCheck } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Empty, FilterSelect, PageHeader, Pagination, PrimaryButton, RowMenu, StatCard, StatusBadge, usePaged } from "@/components/ui";
import { RwandaMap } from "@/components/ui/RwandaMap";
import { DonutLegend, GREEN, GREY, ORANGE, TH } from "@/components/widgets";
import { CRUMB, CoActivityCard, facTone } from "@/components/compliance/common";
import { FacilityStatusModal, RegisterFacilityModal, ScheduleInspectionModal } from "@/components/compliance/forms";
import { useStore } from "@/lib/store";
import { FACILITY_TYPES, type Facility, type FacilityStatus } from "@/lib/compliance";
import { Split } from "@/components/Split";

export default function SitesPage() {
  const router = useRouter();
  const facilities = useStore((s) => s.facilities);
  const [type, setType] = useState("");
  const [modal, setModal] = useState<null | "new" | { inspect: string } | { f: Facility; to: FacilityStatus }>(null);
  const rows = facilities.filter((f) => !type || f.type === type);
  const { rows: page, pager } = usePaged(rows, 6);
  const n = (k: keyof Facility, v: string) => facilities.filter((f) => f[k] === v).length;
  const sites = n("type", "Mining Site");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Sites & Facilities" subtitle="Monitor and manage all mining and mineral facilities across the supply chain." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><PrimaryButton icon={IconPlus} onClick={() => setModal("new")}>Register Site / Facility</PrimaryButton></>} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconMapPin} tone="green" label="Total Sites" value={sites} delta="+8%" note="vs last month" spark={[3, 4, 3, 5, 4, 6, 7]} />
        <StatCard icon={IconBuildingFactory2} tone="orange" label="Total Facilities" value={facilities.length - sites} delta="+6%" note="vs last month" spark={[2, 3, 3, 4, 3, 5, 5]} />
        <StatCard icon={IconCircleCheck} tone="green" label="Operational" value={n("status", "Operational")} delta="+5%" note="vs last month" spark={[3, 4, 5, 5, 6, 6, 7]} />
        <StatCard icon={IconAlertTriangle} tone="gray" label="Under Review" value={n("status", "Under Review") + n("status", "Suspended")} delta="+0%" note="vs last month" spark={[1, 2, 2, 3, 2, 3, 3]} />
      </div>

      <Split cols="xl:grid-cols-[1fr_1.4fr]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconMapPin} iconClass="text-accent">Sites Overview</CardTitle>
            <RwandaMap className="mt-4" height={300} valueLabel="Facilities" shade={false} live={false} sites={rows.map((f) => ({ name: f.name, district: f.location.split(",")[0], lat: f.lat, lng: f.lng, status: f.status === "Operational" ? ("active" as const) : ("inactive" as const), value: 1 }))} />
            <ul className="mt-3 flex flex-wrap gap-4 text-sm">
              <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-[#1F5B3A]" />Operational</li>
              <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-accent" />Under review or suspended</li>
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconChartPie} iconClass="text-[#1F5B3A]">Facility Types</CardTitle>
            <DonutLegend center={String(facilities.length)} sub="Total" segments={FACILITY_TYPES.map((t, i) => ({ label: `${t} · ${n("type", t)}`, value: n("type", t), color: [GREEN, ORANGE, "#60A5FA", "#E7DCC5", "#9CB8A6"][i] }))} />
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5">
              <CardTitle icon={IconBuildingCommunity} iconClass="text-[#1F5B3A]">Sites & Facilities List</CardTitle>
              <FilterSelect label="All Types" options={[...FACILITY_TYPES]} value={type} onChange={setType} />
            </div>
            <div className="mt-4 px-2">
              {page.length === 0 ? (
                <Empty>No facilities of this type.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <TH cols={["Name", "Type", "Location", "Status", "Last Audit", "Actions"]} />
                  <tbody>
                    {page.map((f) => (
                      <tr key={f.id} className="border-b border-gray-100 last:border-0">
                        <td className="px-3 py-3 font-medium"><Link href={`/compliance/sites/${f.id}`} className="hover:text-[#1F5B3A] hover:underline">{f.name}</Link></td>
                        <td className="px-3"><StatusBadge tone="success" dot={false}>{f.type}</StatusBadge></td>
                        <td className="px-3">{f.location}</td>
                        <td className="px-3"><StatusBadge tone={facTone[f.status]}>{f.status}</StatusBadge></td>
                        <td className="px-3 text-ink/70">{f.lastAudit}</td>
                        <td className="px-3 text-right">
                          <RowMenu
                            items={[
                              { label: "Open", icon: IconEye, onClick: () => router.push(`/compliance/sites/${f.id}`) },
                              { label: "Schedule inspection", icon: IconCalendarPlus, onClick: () => setModal({ inspect: f.id }) },
                              ...(f.status !== "Operational" ? [{ label: "Clear to operate", icon: IconPlayerPlay, onClick: () => setModal({ f, to: "Operational" as const }) }] : []),
                              ...(f.status === "Operational" ? [{ label: "Put under review", icon: IconShieldCheck, onClick: () => setModal({ f, to: "Under Review" as const }) }] : []),
                              ...(f.status !== "Suspended" ? [{ label: "Suspend", icon: IconPlayerPause, danger: true, onClick: () => setModal({ f, to: "Suspended" as const }) }] : []),
                            ]}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <Pagination {...pager} noun="facilities" />
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconShieldCheck} iconClass="text-accent">Compliance Status</CardTitle>
            <DonutLegend
              center={`${Math.round((n("compliance", "Compliant") / Math.max(1, facilities.length)) * 100)}%`}
              sub="Compliant"
              segments={[{ label: `Compliant · ${n("compliance", "Compliant")}`, value: n("compliance", "Compliant"), color: GREEN }, { label: `Requires Attention · ${n("compliance", "Requires Attention")}`, value: n("compliance", "Requires Attention"), color: ORANGE }, { label: `Non-Compliant · ${n("compliance", "Non-Compliant")}`, value: n("compliance", "Non-Compliant"), color: GREY }]}
            />
          </Card>
          <CoActivityCard area="site" />
        </div>
      </Split>

      {modal === "new" && <RegisterFacilityModal onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && "inspect" in modal && <ScheduleInspectionModal facilityId={modal.inspect} onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && "to" in modal && <FacilityStatusModal facility={modal.f} status={modal.to} onClose={() => setModal(null)} />}
    </>
  );
}
