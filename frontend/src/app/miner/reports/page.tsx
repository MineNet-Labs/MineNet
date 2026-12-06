"use client";

import { useMemo, useState } from "react";
import {
  IconAlertTriangle,
  IconChartBar,
  IconChartPie,
  IconCheck,
  IconClock,
  IconDownload,
  IconEye,
  IconFileText,
  IconFilter,
  IconFlame,
  IconGauge,
  IconRefresh,
  IconRoute,
  IconShieldCheck,
} from "@tabler/icons-react";
import { ComplianceGauges, ExtractionHeatmap, InspectionFunnel, SupplyChainSankey } from "@/components/ui/analytics";
import {
  Card,
  CardTitle,
  DateRange,
  Modal,
  PageHeader,
  PrimaryButton,
  RowMenu,
  StatCard,
  StatusBadge,
  statusTone,
  toast,
} from "@/components/ui";
import { AreaChart, Donut, LiveBadge } from "@/components/ui/charts";
import { fmtKg, parseDate, type AppData } from "@/lib/data";
import { monthlyByMineral } from "@/lib/series";
import { siteName, useStore } from "@/lib/store";
import { downloadCSV, downloadFile } from "@/lib/csv";

type Report = { id: string; name: string; type: "Mining Activity" | "Compliance" | "Safety" | "Other"; period: string; generated: string; status: "Completed" | "Pending" };

const icons = {
  "Mining Activity": { icon: IconChartBar, cls: "text-accent" },
  Compliance: { icon: IconShieldCheck, cls: "text-[#1F5B3A]" },
  Safety: { icon: IconAlertTriangle, cls: "text-[#3B6FB6]" },
  Other: { icon: IconFileText, cls: "text-ink/60" },
};

const TYPES: Report["type"][] = ["Mining Activity", "Compliance", "Safety", "Other"];
const PERIOD = "To date";
const fmtToday = () => new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ReportsPage() {
  const state = useStore((s) => s);
  // Reports are built from the current records when downloaded, so each type is always available.
  const [generated, setGenerated] = useState<Record<string, string>>({});
  const reports: Report[] = TYPES.map((type, i) => ({ id: `RPT-${String(i + 1).padStart(3, "0")}`, name: `${type} report`, type, period: PERIOD, generated: generated[type] ?? "On download", status: "Completed" }));
  const a = useMemo(() => analytics(state), [state]);
  const [showAll, setShowAll] = useState(false);
  const [preview, setPreview] = useState<Report | null>(null);
  const shown = showAll ? reports : reports.slice(0, 3);

  const reportText = (r: Report) => {
    const lots = state.lots.slice(0, 8).map((l) => `  ${l.id}  ${l.mineral.padEnd(12)} ${fmtKg(l.quantityKg).padStart(9)}  ${l.status}  ${siteName(state, l.siteId)}`).join("\n");
    return `MINENET · ${r.name}\nReport ${r.id} · ${r.type} · ${r.period}\nGenerated ${r.generated} · Status: ${r.status}\n\nSites: ${state.sites.length} (${state.sites.filter((s) => s.status === "Active").length} active)\nWorkers: ${state.workers.length}\nMineral lots: ${state.lots.length}\nApproved extraction: ${fmtKg(state.records.filter((x) => x.status === "Approved").reduce((t, x) => t + x.quantityKg, 0))}\n\nRecent lots:\n${lots}\n`;
  };

  const download = (r: Report) => {
    if (r.status !== "Completed") {
      toast(`${r.name} is still being generated`, "info");
      return;
    }
    setGenerated((g) => ({ ...g, [r.type]: fmtToday() }));
    downloadFile(`${r.id}_${r.type.replace(/ /g, "_")}.txt`, reportText({ ...r, generated: fmtToday() }));
    toast(`${r.name} downloaded`);
  };

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="View detailed reports, insights and analytics across the platform"
        crumb={{ icon: IconChartBar, label: "Reports" }}
        actions={
          <>
            <DateRange />
            <PrimaryButton
              icon={IconDownload}
              onClick={() => {
                downloadCSV("minenet-reports", reports, [
                  ["Report ID", (r) => r.id],
                  ["Name", (r) => r.name],
                  ["Type", (r) => r.type],
                  ["Period", (r) => r.period],
                  ["Generated", (r) => r.generated],
                  ["Status", (r) => r.status],
                ]);
                toast(`${reports.length} reports exported`);
              }}
            >
              Export All Reports
            </PrimaryButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconChartBar} tone="orange" label="Mineral lots" value={state.lots.length} />
        <StatCard icon={IconCheck} tone="green" label="Verified lots" value={a.verified} />
        <StatCard icon={IconClock} tone="orange" label="Open inspections" value={a.openInspections} />
        <StatCard icon={IconFileText} tone="gray" label="Approved extraction" value={fmtKg(a.approvedKg)} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_402px]">
        <Card className="p-5">
          <CardTitle icon={IconChartBar}>
            <span className="flex items-center gap-3">Approved extraction (t) <LiveBadge /></span>
          </CardTitle>
          <div className="mt-4">
            <AreaChart height={240} xLabels={a.monthly.labels} yMax={Math.max(1, ...a.monthly.totals) * 1.2} series={[{ name: "Approved", color: "#1F5B3A", values: a.monthly.totals, fillOpacity: 0.2 }]} unit=" t" />
          </div>
        </Card>

        <Card className="flex flex-col p-5">
          <CardTitle icon={IconChartPie}>Lots by status</CardTitle>
          <div className="my-auto flex items-center gap-7 pt-5">
            <Donut size={150} thickness={24} gap={3} labels={a.byStatus.map((x) => x.label)} segments={a.byStatus.map((x) => ({ value: x.value, color: x.color }))}>
              <div>
                <p className="font-heading text-2xl font-bold">{state.lots.length}</p>
                <p className="text-[13px] text-ink/70">Total</p>
              </div>
            </Donut>
            <ul className="flex-1 space-y-4 text-sm">
              {a.byStatus.map((x) => (
                <li key={x.label} className="flex justify-between">
                  <span className="flex items-center gap-3"><i className="size-2.5 rounded-full" style={{ background: x.color }} />{x.label}</span>
                  <span className="text-[15px]">{x.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <CardTitle
          icon={IconFileText}
          action={
            <button onClick={() => setShowAll((s) => !s)} className="text-[15px] text-accent hover:underline">
              {showAll ? "Show less" : "View All →"}
            </button>
          }
        >
          Recent Reports
        </CardTitle>
        <div className="overflow-x-auto">
          <table className="mt-5 w-full text-left text-base">
            <thead className="bg-head text-ink/80">
              <tr>
                {["Report Name", "Type", "Period", "Generated On", "Status"].map((h) => <th key={h} className="px-4 py-3 font-normal">{h}</th>)}
                <th className="px-4 text-right font-normal">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const I = icons[r.type];
                return (
                  <tr key={r.id} className="border-b border-gray-100">
                    <td className="px-4 py-4"><span className="flex items-center gap-3"><I.icon className={`size-5 ${I.cls}`} />{r.name}</span></td>
                    <td className="px-4 text-ink/70">{r.type}</td>
                    <td className="px-4 text-ink/70">{r.period}</td>
                    <td className="px-4 text-ink/70">{r.generated}</td>
                    <td className="px-4"><StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge></td>
                    <td className="px-4">
                      <span className="flex items-center justify-end gap-4">
                        <button onClick={() => download(r)} className="flex items-center gap-2 hover:text-[#1F5B3A]"><IconDownload className="size-4" /> Download</button>
                        <RowMenu
                          items={[
                            { label: "Preview", icon: IconEye, onClick: () => setPreview(r) },
                            {
                              label: "Regenerate",
                              icon: IconRefresh,
                              onClick: () => {
                                setGenerated((g) => ({ ...g, [r.type]: fmtToday() }));
                                toast(`${r.name} regenerated`);
                              },
                            },
                          ]}
                        />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Supply-chain analytics — beyond the Figma */}
      <div className="flex items-center gap-3 pt-2 pl-2">
        <h2>Supply Chain Analytics</h2>
        <LiveBadge />
      </div>

      <Card className="p-5">
        <CardTitle icon={IconRoute}>Chain of Custody Flow</CardTitle>
        <p className="mt-1 text-sm text-ink/70">Tonnes moving from mine sites through inspection, storage, processing and refining to buyers.</p>
        <div className="mt-4"><SupplyChainSankey nodes={a.flow.nodes} links={a.flow.links} /></div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconGauge}>Compliance Health</CardTitle>
          <ComplianceGauges items={a.gauges} />
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconFilter}>Inspection Pipeline</CardTitle>
          <InspectionFunnel stages={a.funnel} />
        </Card>
      </div>

      <Card className="p-5">
        <CardTitle icon={IconFlame}>Extraction by Site and Weekday (kg, last 4 weeks)</CardTitle>
        {a.heat.length ? <ExtractionHeatmap rows={a.heat} /> : <p className="mt-4 text-sm text-ink/60">No extraction recorded in the last 4 weeks.</p>}
      </Card>

      {preview && (
        <Modal title={preview.name} subtitle={`${preview.id} · ${preview.period}`} onClose={() => setPreview(null)} width={720}>
          <pre className="rounded-xl bg-page p-4 text-xs leading-relaxed whitespace-pre-wrap">{reportText(preview)}</pre>
        </Modal>
      )}
    </>
  );
}

/** Report analytics computed from the store: nothing here is estimated or sample data. */
function analytics(s: AppData) {
  const now = Date.now();
  const lots = s.lots;
  const verified = lots.filter((l) => l.status === "Verified").length;
  const ins = s.inspections;
  const done = ins.filter((i) => i.status === "Completed").length;
  const failed = ins.filter((i) => i.status === "Rejected").length;
  const sites = s.sites;
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
  const tonnes = (list: typeof lots) => +(list.reduce((t, l) => t + l.quantityKg, 0) / 1000).toFixed(2);
  const flowNodes = [
    ...sites.map((x) => ({ id: `site:${x.id}`, title: x.name, color: "#1F5B3A" })),
    { id: "Verified", title: "Verified lots", color: "#4F8A66" },
    { id: "Pending", title: "Awaiting inspection", color: "#E8792B" },
    { id: "Rejected", title: "Rejected", color: "#DC2626" },
  ];
  const flowLinks = sites.flatMap((x) => (["Verified", "Pending", "Rejected"] as const).map((st) => ({ source: `site:${x.id}`, target: st, value: tonnes(lots.filter((l) => l.siteId === x.id && l.status === st)) })));
  const since = now - 28 * 86_400_000;
  const heat = sites
    .map((x) => {
      const kg = DAY_LABELS.map(() => 0);
      s.records.filter((r) => r.siteId === x.id && parseDate(r.date) >= since).forEach((r) => (kg[(new Date(parseDate(r.date)).getDay() + 6) % 7] += r.quantityKg));
      return { site: x.name, kg };
    })
    .filter((r) => r.kg.some((v) => v > 0));
  return {
    verified,
    openInspections: ins.filter((i) => i.status !== "Completed" && i.status !== "Rejected").length,
    approvedKg: s.records.filter((r) => r.status === "Approved").reduce((t, r) => t + r.quantityKg, 0),
    monthly: monthlyByMineral(s.records),
    byStatus: [
      { label: "Verified", value: verified, color: "#1F5B3A" },
      { label: "Pending", value: lots.filter((l) => l.status === "Pending").length, color: "#E07B39" },
      { label: "Rejected", value: lots.filter((l) => l.status === "Rejected").length, color: "#4B5563" },
    ],
    gauges: [
      { label: "Lots verified", value: pct(verified, lots.length), color: "#1F5B3A" },
      { label: "Inspection pass rate", value: pct(done, done + failed), color: "#4F8A66" },
      { label: "Licences valid", value: pct(sites.filter((x) => parseDate(x.licenceExpiry) > now).length, sites.length), color: "#E8792B" },
    ],
    funnel: [
      { label: "Requested", value: ins.length },
      { label: "Scheduled", value: ins.filter((i) => i.status !== "Pending").length },
      { label: "Inspected", value: done + failed },
      { label: "Passed", value: done },
    ],
    flow: { nodes: flowNodes, links: flowLinks },
    heat,
  };
}
