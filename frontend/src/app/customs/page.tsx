"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import { IconAlertTriangle, IconCircleCheck, IconCoin, IconFileSearch, IconPackageExport, IconPlaneDeparture, IconRoute, IconScan, IconShieldCheck } from "@tabler/icons-react";
import { firstName, PageHeader } from "@/components/ui";
import { KpiRow, KpiTile, LinkRows, MoreLink, Panel, QueueRows, Tag, Timeline, type TimelineRow } from "@/components/ui/RoleCards";
import { Pipeline } from "@/components/widgets";
import { CRUMB, StageBadge, useCustoms } from "@/components/customs/common";
import { fmtKg, fmtNum } from "@/lib/data";
import { EXIT_POINTS, customsChecks, nowMs, type CustomsAction } from "@/lib/customs";
import { fmtWhen } from "@/lib/regulator";

/** How each customs decision reads on the timeline. */
const LOG_TONE: Record<CustomsAction, TimelineRow["tone"]> = {
  "Under review": "ok",
  "Certificate verified": "ok",
  "Tags scanned": "ok",
  "Receipt verified": "ok",
  "Inspection passed": "ok",
  "Hold released": "ok",
  "Export cleared": "ok",
  "Border exit": "ok",
  "Documents requested": "hold",
  "Physical inspection": "hold",
  "Customs hold": "hold",
  "Inspection failed": "warn",
  Seizure: "warn",
};

/** Rows per panel, so the cards of one grid row end at the same height. */
const ROWS = 5;

function CustomsDashboard() {
  const { state, me, rows, log } = useCustoms();
  const n = (...st: string[]) => rows.filter((r) => st.includes(r.stage)).length;
  const done = (stage: string) => stage === "Cleared" || stage === "Exported";
  const pending = rows.filter((r) => r.stage === "New" || r.stage === "Under review");
  const physical = rows.filter((r) => r.stage === "Physical inspection");
  const taxHolds = rows.filter((r) => !done(r.stage) && (!r.d.royaltyPaid || !r.c?.rra.receipt));
  const monthAgo = nowMs() - 30 * 86_400_000;
  const exported = rows.filter((r) => r.c?.exit && r.c.exit.at > monthAgo);
  const cleared = rows.filter((r) => r.c?.release && r.c.release.at > monthAgo);
  const waiting = [...physical, ...pending];

  // Blocking issues on consignments still in progress.
  const alerts = rows
    .filter((r) => !done(r.stage))
    .flatMap((r) => customsChecks(state, r.d, r.c).filter((c) => c.state === "fail" && !c.label.startsWith("Tags scanned")).map((c) => ({ id: r.d.id, label: c.label, note: c.note })));

  return (
    <>
      <PageHeader crumb={CRUMB} title={`Hey there, ${firstName(me.name)}!`} subtitle={`Welcome back · ${me.station}. Mineral exports waiting for customs, and what left Rwanda this month.`} />

      <KpiRow>
        <KpiTile icon={IconPackageExport} label="Pending clearance" value={pending.length} hint={`${fmtKg(pending.reduce((s, r) => s + r.d.qtyKg, 0))} declared`} href="/customs/consignments" />
        <KpiTile icon={IconFileSearch} label="Physical inspection" value={physical.length} hint={physical.length ? "Containers to open" : "None scheduled"} />
        <KpiTile icon={IconCoin} label="Tax / royalty holds" value={taxHolds.length} hint={taxHolds.length ? "Unpaid or no receipt" : "All paid"} alert={taxHolds.length > 0} href="/customs/valuation" />
        <KpiTile icon={IconPlaneDeparture} label="Exported this month" value={exported.length} hint={`USD ${fmtNum(exported.reduce((s, r) => s + r.d.valueUsd, 0))} · ${cleared.length} cleared`} href="/customs/exit" />
      </KpiRow>

      <Panel icon={IconShieldCheck} title="Clearance pipeline">
        <div className="px-5 pb-6">
          <Pipeline
            steps={[
              { icon: IconPackageExport, label: "Declared", value: n("New"), active: n("New") > 0 },
              { icon: IconFileSearch, label: "Under review", value: n("Under review", "Documents requested") },
              { icon: IconScan, label: "Physical inspection", value: n("Physical inspection", "On hold", "Seized") },
              { icon: IconCircleCheck, label: "Cleared", value: n("Cleared"), done: n("Cleared") > 0 },
              { icon: IconPlaneDeparture, label: "Exported", value: n("Exported"), done: true },
            ]}
          />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          icon={IconPackageExport}
          title="Waiting for you"
          count={waiting.length}
          href="/customs/consignments"
          hrefLabel="Open queue"
          footer={waiting.length > ROWS && <MoreLink n={waiting.length - ROWS} href="/customs/consignments" />}
        >
          <QueueRows
            max={ROWS}
            empty="No consignments waiting. Exports appear here once an exporter files a declaration."
            items={waiting.map((r) => ({
              key: r.d.id,
              href: `/customs/consignments/${r.d.id}`,
              title: `${r.d.mineral} · ${fmtKg(r.d.qtyKg)}`,
              id: r.d.id,
              meta: `${r.d.buyer}, ${r.d.destination} · ${r.c?.exitPoint ?? "exit point not set"}`,
              tags: (!r.d.royaltyPaid || !r.c?.rra.receipt) && (
                <>
                  {!r.d.royaltyPaid && <Tag blocking>Royalty unpaid</Tag>}
                  {!r.c?.rra.receipt && <Tag blocking>No RRA receipt</Tag>}
                </>
              ),
              status: <StageBadge stage={r.stage} />,
              action: r.stage === "Physical inspection" ? "Inspect" : "Review",
            }))}
          />
        </Panel>

        <Panel icon={IconAlertTriangle} title="Blocking alerts" count={alerts.length} urgent={alerts.length > 0} footer={alerts.length > ROWS && <MoreLink n={alerts.length - ROWS} href="/customs/consignments" />}>
          <LinkRows max={ROWS} empty="No blocking issues." items={alerts.map((a, i) => ({ key: `${a.id}-${i}`, href: `/customs/consignments/${a.id}`, text: a.label, meta: `${a.id} · ${a.note}` }))} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2" icon={IconShieldCheck} title="Recent decisions" href="/customs/audit">
          <Timeline
            empty="No clearances or holds yet."
            rows={log.slice(0, ROWS).map((l) => ({ key: l.id, tone: LOG_TONE[l.action], text: `${l.action} · ${l.declId}`, when: `${l.by} · ${fmtWhen(l.at)}`, tx: l.txHash }))}
          />
        </Panel>

        <Panel icon={IconRoute} title="By exit point">
          <ul className="divide-y divide-gray-100">
            {EXIT_POINTS.map((p) => {
              const here = rows.filter((r) => r.c?.exitPoint === p);
              const openHere = here.filter((r) => !done(r.stage)).length;
              const out = here.filter((r) => r.stage === "Exported").length;
              return (
                <li key={p} className="flex min-h-[64px] items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="truncate text-[15px] font-medium">{p}</span>
                  <span className="flex shrink-0 gap-4 tabular-nums">
                    <span className={openHere ? "font-medium text-ink" : "text-ink/45"}>{openHere} open</span>
                    <span className="w-20 text-right text-ink/45">{out} exported</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="customs">
      <CustomsDashboard />
    </FirstTimeGate>
  );
}
