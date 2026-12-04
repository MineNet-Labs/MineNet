"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import { pendingReleases } from "@/lib/domain";
import { HrOverview } from "@/components/HrOverview";

import { can } from "@/lib/roles";

import { monthlyByMineral } from "@/lib/series";

import { AnomalyCard } from "@/components/AnomalyCard";

import Link from "next/link";
import { useState, useMemo } from "react";
import {
  IconAlertTriangle,
  IconBox,
  IconCalendar,
  IconChartBar,
  IconCheck,
  IconClock,
  IconFileText,
  IconMapPin,
  IconPick,
  IconPlus,
  IconShieldCheck,
  IconTruck,
} from "@tabler/icons-react";
import { firstName,
  Card,
  CardTitle,
  DateRange,
  MiniSelect,
  PageHeader,
  PrimaryButton,
  StatCard,
  StatusBadge,
  ViewAll,
  statusTone,
} from "@/components/ui";
import { Donut,  LiveBadge, MineralBars } from "@/components/ui/charts";
import { CreateLotModal } from "@/components/forms";
import { clearedAtSite, fmtKg, lotStageLabel } from "@/lib/data";
import { siteName, useStore, useMe } from "@/lib/store";
import { Split } from "@/components/Split";

function OwnerOverview() {
  const me = useMe();
  const allRecords = useStore((st) => st.records);
  const production = useMemo(() => monthlyByMineral(allRecords), [allRecords]);
  const state = useStore((s) => s);
  const { sites, lots, records, inspections } = state;
  const [open, setOpen] = useState(false);

  const active = sites.filter((s) => s.status === "Active").length;
  const extracted = records.filter((r) => r.status === "Approved").reduce((t, r) => t + r.quantityKg, 0);
  const pendingInspections = inspections.filter((i) => i.status === "Pending" || i.status === "Scheduled").length;

  return (
    <>
      <PageHeader
        title={`Hey there, ${firstName(me.name)}!`}
        subtitle="Welcome back, here is what's happening in your mining operations."
        actions={
          <>
            <DateRange />
            {can.registerLot(me.role) && <PrimaryButton icon={IconPlus} onClick={() => setOpen(true)}>Register Lot at Site</PrimaryButton>}
          </>
        }
      />

      {pendingReleases(state, me.id).length > 0 && (
        <Link href={`/miner/mineral-lots/${pendingReleases(state, me.id)[0].lotId}`} className="flex flex-wrap items-center gap-4 rounded-[22px] border border-[#f6d6bd] bg-accent-soft/60 p-5 hover:shadow-sm">
          <IconClock className="size-6 text-accent" />
          <span className="flex-1 text-[15px]">
            <b className="font-semibold">Lots are waiting to leave your site</b> · confirm when the transporter collects{" "}
            {pendingReleases(state, me.id).map((t) => `${t.lotId} (${t.id})`).join(" · ")}
          </span>
          <span className="text-sm font-medium text-accent">Review</span>
        </Link>
      )}
      {me.role === "Owner" && state.approvals.some((a) => a.status === "Pending") && (
        <Link href="/miner/approvals" className="flex flex-wrap items-center gap-4 rounded-[22px] border border-[#f6d6bd] bg-accent-soft/60 p-5 hover:shadow-sm">
          <IconClock className="size-6 text-accent" />
          <span className="flex-1 text-[15px]">
            <b className="font-semibold">Site managers are waiting for your approval</b> ·{" "}
            {state.approvals.filter((a) => a.status === "Pending").map((a) => a.summary).slice(0, 2).join(" · ")}
          </span>
          <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-accent">Review</span>
        </Link>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/miner/mining-sites" className="block"><StatCard icon={IconPick} tone="orange" label="Registered Sites" value={sites.length} delta="+1" spark={[3, 4, 3.5, 5, 4.5, 6, 9]} /></Link>
        <Link href="/miner/mineral-lots" className="block"><StatCard icon={IconBox} tone="orange" label="Mineral Lots" value={lots.length} delta="+12%" spark={[3, 3.5, 4, 4.5, 5, 6, 9]} /></Link>
        <Link href="/miner/extraction-records" className="block"><StatCard icon={IconTruck} tone="green" label="Extraction Recorded" value={fmtKg(extracted)} delta="+8%" spark={[3, 4, 3.2, 5, 4, 6, 5, 8]} /></Link>
        <Link href="/miner/inspections" className="block">
          <StatCard
            icon={IconShieldCheck}
            tone="orange"
            label="Pending Inspections"
            value={pendingInspections}
            deltaDir="none"
            delta={<span className="flex items-center gap-1 text-accent"><IconClock className="size-3.5" stroke={2.5} /> Due soon</span>}
            note=""
            spark={[3, 3.5, 3.2, 4, 3.8, 5, 8]}
          />
        </Link>
      </div>

      <Split cols="xl:grid-cols-[1fr_392px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconChartBar} action={<MiniSelect options={["Last 6 Months", "Last 3 Months", "This year"]} />}>
              <span className="flex items-center gap-3">Production Overview <LiveBadge /></span>
            </CardTitle>
            <div className="mt-3 mb-2 flex flex-wrap justify-end gap-x-6 gap-y-1 text-[15px]">
              {production.series.map((m) => (
                <span key={m.name} className="flex items-center gap-2"><i className="size-2.5 rounded-full" style={{ background: m.color }} /> {m.name}</span>
              ))}
            </div>
            {production.series.length ? (
              <MineralBars labels={production.labels} series={production.series} />
            ) : (
              <p className="py-16 text-center text-sm text-ink/60">No approved extraction records yet.</p>
            )}
          </Card>
          <Card className="p-5 pt-5">
            <div className="px-2">
              <CardTitle icon={IconBox} action={<ViewAll href="/miner/mineral-lots" />}>Recent Mineral Lots</CardTitle>
            </div>
            <div className="overflow-x-auto">
              <table className="mt-5 w-full text-left text-[15px]">
                <thead className="bg-head text-ink">
                  <tr>{["Lot ID", "Mineral", "Site", "Weight", "Status", "Date"].map((h) => <th key={h} className="px-3 py-3 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {/* HQ sees lots once the company inspector has cleared them; site teams see their own. */}
                  {lots.filter((l) => me.role !== "Owner" || l.status === "Verified" || (l.status === "Pending" && clearedAtSite(state, l.id))).slice(0, 8).map((l) => (
                    <tr key={l.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3">
                        <Link href={`/miner/mineral-lots?q=${l.id}`} className="hover:text-[#1F5B3A] hover:underline">{l.id}</Link>
                      </td>
                      <td className="px-3">{l.mineral}</td>
                      <td className="px-3">
                        <Link href={`/miner/mining-sites/${l.siteId}`} className="hover:text-[#1F5B3A] hover:underline">{siteName(state, l.siteId)}</Link>
                      </td>
                      <td className="px-3">{fmtKg(l.quantityKg)}</td>
                      <td className="px-3"><StatusBadge tone={statusTone(l.status)}>{lotStageLabel(state, l)}</StatusBadge></td>
                      <td className="px-3">{l.created}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconMapPin} action={<ViewAll href="/miner/mining-sites" />}>Site Status</CardTitle>
            <div className="mt-6 flex items-center gap-8 pl-4">
              <Donut
                size={152}
                thickness={14}
                labels={["Active", "Inactive"]}
                segments={[
                  { value: active, color: "#1F5B3A" },
                  { value: sites.length - active, color: "#F7D7BD" },
                ]}
              >
                <div>
                  <p className="font-heading text-3xl font-bold">{sites.length}</p>
                  <p className="text-[13px] text-ink/80">Total Sites</p>
                </div>
              </Donut>
              <ul className="space-y-4 text-[15px]">
                <li className="flex items-center gap-3"><i className="size-2.5 rounded-full bg-[#1F5B3A]" /> Active <b className="ml-6 font-semibold">{active}</b></li>
                <li className="flex items-center gap-3"><i className="size-2.5 rounded-full bg-[#F7D7BD]" /> Inactive <b className="ml-4 font-semibold">{sites.length - active}</b></li>
              </ul>
            </div>
            <div className="mt-6 flex items-center gap-4 rounded-2xl bg-primary-soft px-4 py-4">
              <span className="grid size-8 place-items-center rounded-full bg-[#1F5B3A]"><IconCheck className="size-4 text-white" stroke={3} /></span>
              <p className="text-sm text-ink/90">
                <b className="font-semibold text-[#1F5B3A]">{Math.round((active / Math.max(1, sites.length)) * 100)}%</b> of mining sites<br />are operational
              </p>
            </div>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconAlertTriangle} action={<ViewAll href="/miner/inspections" />}>Action Required</CardTitle>
            <ul className="mt-5 space-y-2 border-b border-gray-200 pb-5">
              {[
                { icon: IconCalendar, title: "Inspection due", sub: "ML-2025-1047 – Kigali Site", when: "Today", href: "/miner/inspections" },
                { icon: IconFileText, title: "Licence expiry reminder", sub: "Musanze Site Licence", when: "In 7 days", href: "/miner/documents" },
              ].map(({ icon: Icon, title, sub, when, href }) => (
                <li key={title}>
                  <Link href={href} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-page">
                    <span className="grid size-10 place-items-center rounded-full bg-accent-soft"><Icon className="size-5 text-accent" stroke={1.8} /></span>
                    <div className="flex-1">
                      <p className="text-[15px] font-medium">{title}</p>
                      <p className="text-[13px] text-ink/70">{sub}</p>
                    </div>
                    <span className="rounded-full bg-accent-soft px-3 py-1 text-sm text-accent">{when}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex items-center gap-2 text-[17px] font-medium"><IconClock className="size-5" /> Recent Activity</p>
            <div className="mt-4 flex gap-4 text-sm">
              <span className="mt-1.5 size-2 rounded-full bg-accent" />
              <b className="font-medium">2h ago</b>
              <div>
                <p>New mineral lot registered</p>
                <p className="text-[13px] text-ink/60">{lots[0]?.id} – {lots[0]?.mineral}</p>
              </div>
            </div>
          </Card>
          <AnomalyCard limit={2} />
        </div>
      </Split>


      {open && <CreateLotModal onClose={() => setOpen(false)} />}
    </>
  );
}

/** HR gets a people-focused home; owners and site managers get operations. */
function MinerOverview() {
  const me = useMe();
  return me.role === "HR" ? <HrOverview /> : <OwnerOverview />;
}

export default function Page() {
  return (
    <FirstTimeGate portal="miner">
      <MinerOverview />
    </FirstTimeGate>
  );
}
