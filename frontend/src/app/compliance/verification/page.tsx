"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconAlertCircle, IconBulb, IconCertificate, IconChartBar, IconCheck, IconCircleCheck, IconClock, IconEye, IconFileText, IconFlask, IconPlus, IconScale, IconShieldCheck, IconX, type Icon as TablerIcon } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Empty, PageHeader, Pagination, PrimaryButton, RowMenu, StatCard, StatusBadge, toast, usePaged } from "@/components/ui";
import { AreaChart } from "@/components/ui/charts";
import { DonutLegend, GREEN, ORANGE, TH } from "@/components/widgets";
import { CRUMB, CoActivityCard, Pri, verTone } from "@/components/compliance/common";
import { DecisionModal, SubmitVerificationModal } from "@/components/compliance/forms";
import { useStore } from "@/lib/store";
import { setVerification, type Verification, type VerifyType } from "@/lib/compliance";
import { Split } from "@/components/Split";

const ICON: Record<VerifyType, TablerIcon> = { Certificate: IconFileText, "Quality Report": IconShieldCheck, "Compliance Doc": IconScale, "Origin Certificate": IconCertificate, "Lab Certificate": IconFlask };
const TABS = ["All", "Pending", "In Review", "Approved", "Rejected"] as const;

export default function VerificationPage() {
  const router = useRouter();
  const all = useStore((s) => s.verifications);
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [modal, setModal] = useState<null | "new" | { rec: Verification; approve: boolean }>(null);
  const rows = all.filter((v) => tab === "All" || v.status === tab);
  const { rows: page, pager } = usePaged(rows, 6);
  const n = (st: Verification["status"]) => all.filter((v) => v.status === st).length;
  const decided = n("Approved") + n("Rejected");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Verification" subtitle="Validate records, documents and mineral authenticity across the supply chain." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><PrimaryButton icon={IconPlus} onClick={() => setModal("new")}>Verify Record</PrimaryButton></>} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconFileText} tone="green" label="Total Verifications" value={all.length} delta="+12%" note="vs last month" spark={[3, 4, 3, 5, 4, 6, 7]} />
        <StatCard icon={IconAlertCircle} tone="orange" label="Pending Verification" value={n("Pending") + n("In Review")} delta="+8%" note="vs last month" spark={[2, 3, 3, 4, 3, 5, 5]} />
        <StatCard icon={IconCircleCheck} tone="green" label="Verified This Month" value={n("Approved")} delta="+15%" note="vs last month" spark={[3, 4, 5, 5, 6, 6, 7]} />
        <StatCard icon={IconClock} tone="gray" label="Avg. Verification Time" value="2.4 hrs" deltaDir="down" delta="-18%" note="vs last month" spark={[5, 4, 4, 3, 3, 2, 2]} />
      </div>

      <Split cols="xl:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-5">
          <Card className="pt-5">
            <div className="px-5"><CardTitle icon={IconShieldCheck} iconClass="text-accent">Verification Queue</CardTitle></div>
            <div className="mx-5 mt-4 flex flex-wrap gap-1 rounded-xl bg-page p-1">
              {TABS.map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm ${tab === t ? "bg-white font-medium text-accent shadow-sm" : "text-ink/70 hover:text-ink"}`}>
                  {t} ({t === "All" ? all.length : n(t)})
                </button>
              ))}
            </div>
            <div className="px-2 pt-3">
              {page.length === 0 ? (
                <Empty>Nothing here.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <TH cols={["Record ID", "Type", "Related Lot", "Submitted By", "Submitted On", "Priority", "Status", "Actions"]} />
                  <tbody>
                    {page.map((v) => {
                      const Icon = ICON[v.type];
                      return (
                        <tr key={v.id} className="border-b border-gray-100 last:border-0">
                          <td className="px-3 py-3 font-medium"><Link href={`/compliance/verification/${v.id}`} className="hover:text-[#1F5B3A] hover:underline">{v.id}</Link></td>
                          <td className="px-3"><span className="flex items-center gap-1.5"><Icon className="size-4 text-[#2563eb]" />{v.type}</span></td>
                          <td className="px-3"><Link href={`/compliance/audit?lot=${v.ref}`} className="hover:text-[#1F5B3A] hover:underline">{v.ref}</Link></td>
                          <td className="px-3">{v.submittedBy}</td>
                          <td className="px-3 text-ink/70">{v.submitted}</td>
                          <td className="px-3"><Pri p={v.priority} /></td>
                          <td className="px-3"><StatusBadge tone={verTone[v.status]}>{v.status}</StatusBadge></td>
                          <td className="px-3 text-right">
                            <RowMenu
                              items={[
                                { label: "Open", icon: IconEye, onClick: () => router.push(`/compliance/verification/${v.id}`) },
                                ...(v.status === "Pending" ? [{ label: "Start review", icon: IconChartBar, onClick: () => (setVerification(v, { status: "In Review" }), toast(`${v.id} in review`)) }] : []),
                                ...(v.status === "Pending" || v.status === "In Review"
                                  ? [
                                      { label: "Approve", icon: IconCheck, onClick: () => setModal({ rec: v, approve: true }) },
                                      { label: "Reject", icon: IconX, danger: true, onClick: () => setModal({ rec: v, approve: false }) },
                                    ]
                                  : []),
                              ]}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <Pagination {...pager} noun="records" />
          </Card>
          <CoActivityCard area="verification" title="Recent Verification Activity" />
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconChartBar} iconClass="text-[#1F5B3A]">Verification Status</CardTitle>
            <DonutLegend size={150} center={`${Math.round((n("Approved") / Math.max(1, all.length)) * 100)}%`} sub="Verified" segments={[{ label: `Verified · ${n("Approved")}`, value: n("Approved"), color: GREEN }, { label: `Pending · ${n("Pending") + n("In Review")}`, value: n("Pending") + n("In Review"), color: ORANGE }, { label: `Rejected · ${n("Rejected")}`, value: n("Rejected"), color: "#DC2626" }]} />
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconBulb} iconClass="text-accent">Verification Insights</CardTitle>
            <div className="mt-2 flex gap-4 text-sm">
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-[#1F5B3A]" />Verified</span>
              <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-accent" />Pending</span>
            </div>
            <AreaChart height={180} live={false} xLabels={["Jan", "Feb", "Mar", "Apr", "May", "Jun"]} series={[{ color: GREEN, values: [55, 72, 98, 104, 108, 100 + decided] }, { color: ORANGE, values: [30, 50, 72, 80, 82, 90 + n("Pending")] }]} />
          </Card>
        </div>
      </Split>

      {modal === "new" && <SubmitVerificationModal onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && <DecisionModal record={modal.rec} approve={modal.approve} onClose={() => setModal(null)} />}
    </>
  );
}
