"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import Link from "next/link";
import { IconAlertOctagon, IconBan, IconCalendarEvent, IconCertificate, IconClockExclamation, IconGauge, IconLock, IconMapPin } from "@tabler/icons-react";
import { firstName, Card, CardTitle, Empty, PageHeader, StatCard, StatusBadge, ViewAll } from "@/components/ui";
import { CRUMB, RegBadge, dirTone, fieldTone, siteNameOf, useRegulator } from "@/components/regulator/common";
import { CapBar } from "@/components/inspector/CapBar";
import { Split } from "@/components/Split";
import { capUse, type CapUse } from "@/lib/inspector";
import { fmtWhen, nowMs } from "@/lib/regulator";

function RegulatoryDashboard() {
  const { state, me, sites, inspections, directives, quarantines, incidents, caps, status } = useRegulator();
  const now = nowMs();
  const active = sites.filter((s) => status(s.id) === "Active").length;
  const suspended = sites.filter((s) => status(s.id) === "Suspended").length;
  const usage = caps.map((c) => capUse(state, c.siteId, c.mineral)).filter((c): c is CapUse => !!c).sort((a, b) => b.pct - a.pct);
  const nearCap = usage.filter((u) => u.pct >= 80);
  const overdueInsp = inspections.filter((i) => i.status !== "Completed" && i.due < now);
  const overdueDir = directives.filter((d) => d.status === "Open" && d.dueAt < now);
  const openViolations = directives.filter((d) => d.status === "Open" || d.status === "Remediation submitted" || d.status === "Fix rejected");
  const frozen = quarantines.filter((q) => q.status === "Frozen");
  const openIncidents = incidents.filter((i) => i.status !== "Closed");
  const upcoming = inspections.filter((i) => i.status !== "Completed").sort((a, b) => a.due - b.due);

  return (
    <>
      <PageHeader crumb={CRUMB} title={`Hey there, ${firstName(me.name)}!`} subtitle={`Welcome back, here is today's mineral network · deployed to ${me.districts.join(", ")}. Statutory compliance across ${sites.length} licensed sites.`} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconMapPin} tone="green" label="Active sites" value={active} delta={`${suspended} suspended · ${sites.length - active - suspended} dormant`} deltaDir="none" deltaClass={suspended ? "text-danger" : "text-ink/60"} note="" spark={[5, 6, 6, 7, 6, 7, active]} />
        <StatCard icon={IconGauge} tone="orange" label="Near extraction cap" value={nearCap.length} delta="at or above 80%" deltaDir="none" note="" spark={[1, 2, 2, 3, 3, 4, nearCap.length]} />
        <StatCard icon={IconClockExclamation} tone="violet" label="Overdue statutory items" value={overdueInsp.length + overdueDir.length} delta={`${overdueInsp.length} inspections · ${overdueDir.length} directives`} deltaDir="none" deltaClass="text-danger" note="" spark={[2, 1, 3, 2, 2, 3, overdueInsp.length + overdueDir.length]} />
        <StatCard icon={IconAlertOctagon} tone="gray" label="Open violations" value={openViolations.length} delta={`${frozen.length} lots frozen · ${openIncidents.length} incidents`} deltaDir="none" note="" spark={[3, 4, 3, 5, 4, 4, openViolations.length]} />
      </div>

      <Split cols="xl:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <CardTitle icon={IconCertificate} iconClass="text-[#1F5B3A]" action={<ViewAll href="/regulator/concessions" />}>Concessions in your districts</CardTitle>
          <ul className="mt-4 divide-y divide-gray-100">
            {sites.map((s) => {
              const peak = usage.filter((u) => u.siteId === s.id).reduce((m, u) => Math.max(m, u.pct), 0);
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{s.name}</span>
                    <span className="block text-sm text-ink/60">{s.district} · {s.licence} · until {s.licenceExpiry}</span>
                  </span>
                  <span className={`text-sm ${peak >= 100 ? "text-danger" : peak >= 80 ? "text-accent" : "text-ink/60"}`}>{peak ? `${Math.round(peak)}% of cap` : "no output"}</span>
                  <RegBadge status={status(s.id)} />
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-5">
          <CardTitle icon={IconGauge} action={<ViewAll href="/regulator/traceability" label="Traceability" />}>Sites nearing caps</CardTitle>
          <div className="mt-5 space-y-5">
            {usage.slice(0, 5).map((c) => <CapBar key={c.siteId + c.mineral} cap={c} compact label={<>{siteNameOf(sites, c.siteId)} <span className="text-ink/55">· {c.mineral}</span></>} />)}
            {usage.length === 0 && <Empty>No ceilings in your districts.</Empty>}
          </div>
        </Card>
      </Split>

      <Split cols="xl:grid-cols-3">
        <Card className="p-5">
          <CardTitle icon={IconCalendarEvent} iconClass="text-violet" action={<ViewAll href="/regulator/schedule" />}>Scheduled inspections</CardTitle>
          <ul className="mt-4 divide-y divide-gray-100">
            {upcoming.slice(0, 5).map((i) => (
              <li key={i.id}>
                <Link href={`/regulator/inspections?id=${i.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-page">
                  <span className="min-w-0 flex-1 text-sm"><b className="block font-medium">{siteNameOf(sites, i.siteId)}</b><span className="text-ink/60">{i.type}{i.announced ? "" : " · unannounced"}</span></span>
                  <span className={`text-sm ${i.due < now ? "font-medium text-danger" : "text-ink/60"}`}>{i.due < now ? `overdue ${fmtWhen(i.due).replace(" ago", "")}` : fmtWhen(i.due)}</span>
                  <StatusBadge tone={fieldTone[i.status]}>{i.status}</StatusBadge>
                </Link>
              </li>
            ))}
            {upcoming.length === 0 && <Empty>Nothing scheduled.</Empty>}
          </ul>
        </Card>

        <Card className="p-5">
          <CardTitle icon={IconBan} iconClass="text-danger" action={<ViewAll href="/regulator/remediation" />}>Open violations</CardTitle>
          <ul className="mt-4 space-y-3">
            {openViolations.slice(0, 4).map((d) => (
              <li key={d.id} className="rounded-2xl border border-gray-100 p-3 text-sm">
                <p className="flex items-center justify-between gap-2 font-medium">{d.id} · {d.kind}<StatusBadge tone={dirTone[d.status]}>{d.status}</StatusBadge></p>
                <p className="mt-1 text-ink/70">{siteNameOf(sites, d.siteId)}: {d.finding}</p>
              </li>
            ))}
            {openViolations.length === 0 && <Empty>No open violations.</Empty>}
          </ul>
        </Card>

        <Card className="p-5">
          <CardTitle icon={IconLock} iconClass="text-violet" action={<ViewAll href="/regulator/traceability" />}>Quarantined lots</CardTitle>
          <ul className="mt-4 space-y-3">
            {frozen.map((q) => (
              <li key={q.id} className="rounded-2xl border border-gray-100 p-3 text-sm">
                <p className="flex items-center justify-between gap-2 font-medium">{q.lotId}<StatusBadge tone="danger">Frozen</StatusBadge></p>
                <p className="mt-1 text-ink/70">{q.reason} · {siteNameOf(sites, q.siteId)} · {fmtWhen(q.at)}</p>
              </li>
            ))}
            {frozen.length === 0 && <Empty>No lots under quarantine.</Empty>}
          </ul>
        </Card>
      </Split>
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="regulator">
      <RegulatoryDashboard />
    </FirstTimeGate>
  );
}
