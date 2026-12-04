"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import { IconBox, IconCalendarExclamation, IconClipboardCheck, IconClock, IconCube, IconGauge, IconLock, IconShieldHalf } from "@tabler/icons-react";
import { firstName, PageHeader, StatusBadge } from "@/components/ui";
import { KpiRow, KpiTile, LinkRows, MoreLink, Panel, PanelEmpty, Timeline, type TimelineRow } from "@/components/ui/RoleCards";
import { CRUMB, SlaBadge, escTone, siteNameOf, useInspector } from "@/components/inspector/common";
import { CapBar } from "@/components/inspector/CapBar";
import { fmtKg } from "@/lib/data";
import { SUB_LABEL, capUse, fmtAgo, hoursUntil, isUrgent, slaLeft, type CapUse, type LogAction } from "@/lib/inspector";

/** How each logged decision reads on the timeline. */
const LOG_TONE: Record<LogAction, TimelineRow["tone"]> = {
  Approved: "ok",
  Verified: "ok",
  Cleared: "ok",
  Confirmed: "ok",
  "Evidence added": "ok",
  "Signed off": "ok",
  Rejected: "warn",
  Excluded: "warn",
  Flagged: "hold",
  "Quality hold": "hold",
};

/** Rows per panel, so cards in one grid row end at the same height. */
const QUEUE_ROWS = 6;
const SIDE_ROWS = 4;

function InspectorDashboard() {
  const { state, me, sites, subs, lotChecks, escalations, attendance, log, caps } = useInspector();
  const pending = subs.filter((x) => x.status === "Pending");
  const lotsPending = lotChecks.filter((x) => x.status === "Pending");
  const holds = lotChecks.filter((x) => x.status === "On hold");
  const withAuditor = escalations.filter((e) => e.status === "With auditor" || e.status === "Evidence requested").sort((a, b) => (a.status === "Evidence requested" ? -1 : b.status === "Evidence requested" ? 1 : b.at - a.at));
  const asked = withAuditor.filter((e) => e.status === "Evidence requested");
  const attOpen = attendance.filter((a) => a.status === "Open").sort((a, b) => a.settlesAt - b.settlesAt);
  const attSoon = attOpen.filter((a) => hoursUntil(a.settlesAt) < 24).length;

  // Everything waiting on the inspector, soonest deadline first.
  const queue = [
    ...pending.map((x) => ({ id: x.id, kind: x.kind, at: x.at, site: x.siteId, label: SUB_LABEL[x.kind], href: x.kind === "production" ? `/inspector/queue/${x.id}` : `/inspector/workers/${x.id}`, detail: x.kind === "production" ? `${fmtKg(x.declaredKg)} ${x.mineral}` : `${x.name} · ${x.role}` })),
    ...lotsPending.map((x) => ({ id: x.id, kind: "lot" as const, at: x.at, site: x.siteId, label: "Lot QC", href: `/inspector/lots/${x.id}`, detail: `${x.lotId} · ${fmtKg(x.scaleKg)} ${x.mineral}` })),
  ].sort((a, b) => slaLeft(a.at, a.kind) - slaLeft(b.at, b.kind));
  const urgent = queue.filter((q) => isUrgent(q.at, q.kind));
  const late = queue.filter((q) => slaLeft(q.at, q.kind) < 0).length;
  const reports = pending.filter((x) => x.kind === "production");

  const usage = caps.map((c) => capUse(state, c.siteId, c.mineral)).filter((c): c is CapUse => !!c).sort((a, b) => b.pct + b.pendingPct - (a.pct + a.pendingPct));
  const nearCap = usage.filter((c) => c.pct >= 80).length;

  return (
    <>
      <PageHeader crumb={CRUMB} title={`Hey there, ${firstName(me.name)}!`} subtitle={`Welcome back, here is today's verification work across your ${sites.length} sites.`} />

      <KpiRow>
        <KpiTile icon={IconClipboardCheck} label="Production reports" value={reports.length} hint={`${pending.length - reports.length} workers to verify`} href="/inspector/queue" />
        <KpiTile icon={IconClock} label="Urgent or overdue" value={urgent.length} hint={late ? `${late} past deadline` : "All within deadline"} alert={late > 0} />
        <KpiTile icon={IconBox} label="Lots awaiting QC" value={lotsPending.length} hint={`${holds.length} on quality hold`} href="/inspector/lots" />
        <KpiTile icon={IconShieldHalf} label="With the auditor" value={withAuditor.length} hint={asked.length ? `${asked.length} need your evidence` : "Nothing asked"} alert={asked.length > 0} href="/inspector/escalations" />
      </KpiRow>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          icon={IconClock}
          title="Needs attention now"
          count={queue.length}
          urgent={late > 0}
          href="/inspector/queue"
          hrefLabel="Open reports"
          footer={queue.length > QUEUE_ROWS && <MoreLink n={queue.length - QUEUE_ROWS} href="/inspector/queue" />}
        >
          <LinkRows
            max={QUEUE_ROWS}
            empty="Nothing waiting. Every submission has been reviewed."
            items={queue.map((q) => ({
              key: q.id,
              href: q.href,
              text: `${q.label} · ${q.id}`,
              meta: `${siteNameOf(sites, q.site)} · ${q.detail} · ${fmtAgo(q.at)}`,
              aside: <SlaBadge at={q.at} kind={q.kind} />,
            }))}
          />
        </Panel>

        <Panel icon={IconGauge} title="Extraction caps" count={nearCap} urgent={usage.some((c) => c.pct >= 100)} href="/inspector/caps">
          <div className="space-y-5 px-5 py-5">
            <p className="text-sm text-ink/60">Approved output against each licence ceiling. Hatched: still waiting for you.</p>
            {usage.slice(0, 5).map((c) => (
              <CapBar key={c.siteId + c.mineral} cap={c} compact label={<>{siteNameOf(sites, c.siteId)} <span className="text-ink/50">· {c.mineral}</span></>} />
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Panel icon={IconLock} title="Mineral holds" count={withAuditor.length} href="/inspector/escalations" footer={withAuditor.length > SIDE_ROWS && <MoreLink n={withAuditor.length - SIDE_ROWS} href="/inspector/escalations" />}>
          {withAuditor.length === 0 ? (
            <PanelEmpty>No holds with the auditor.</PanelEmpty>
          ) : (
            <LinkRows
              max={SIDE_ROWS}
              empty=""
              items={withAuditor.map((e) => ({
                key: e.id,
                href: `/inspector/escalations?q=${e.id}`,
                text: `${e.kind} · ${e.id}`,
                meta: `${e.subject} · ${fmtAgo(e.at)}`,
                aside: <StatusBadge tone={escTone[e.status]}>{e.status === "Evidence requested" ? "Evidence" : "With auditor"}</StatusBadge>,
              }))}
            />
          )}
        </Panel>

        <Panel icon={IconCalendarExclamation} title="Before payroll" count={attOpen.length} urgent={attSoon > 0} href="/inspector/attendance" footer={attOpen.length > SIDE_ROWS && <MoreLink n={attOpen.length - SIDE_ROWS} href="/inspector/attendance" />}>
          <LinkRows
            max={SIDE_ROWS}
            empty="No attendance exceptions. Payroll can run."
            items={attOpen.map((a) => {
              const h = hoursUntil(a.settlesAt);
              return {
                key: a.id,
                href: `/inspector/attendance?q=${a.id}`,
                text: `${a.worker} · ${a.kind}`,
                meta: siteNameOf(sites, a.siteId),
                aside: <StatusBadge tone={h < 24 ? "danger" : "neutral"} icon={IconClock}>{h < 24 ? `${Math.max(0, Math.ceil(h))} h` : `${Math.round(h / 24)} day${Math.round(h / 24) === 1 ? "" : "s"}`}</StatusBadge>,
              };
            })}
          />
        </Panel>

        <Panel icon={IconCube} title="On-chain confirmations" href="/inspector/history" className="lg:col-span-2 xl:col-span-1">
          <Timeline
            empty="No decisions yet."
            rows={log.slice(0, SIDE_ROWS).map((l) => ({
              key: l.id,
              tone: LOG_TONE[l.action],
              text: `${l.action} · ${l.ref}`,
              when: `${l.subject} · ${fmtAgo(l.at)}`,
              tx: l.chain === "pending" ? "pending" : l.txHash,
            }))}
          />
        </Panel>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="inspector">
      <InspectorDashboard />
    </FirstTimeGate>
  );
}
