"use client";

import { useMemo, useState } from "react";
import { IconAlertTriangle, IconChartLine, IconGauge, IconInfoCircle } from "@tabler/icons-react";
import { Card, CardTitle, FilterSelect, PageHeader, StatusBadge } from "@/components/ui";
import { AreaChart } from "@/components/ui/charts";
import { TH } from "@/components/widgets";
import { Split } from "@/components/Split";
import { CRUMB, siteNameOf, useInspector } from "@/components/inspector/common";
import { CapBar } from "@/components/inspector/CapBar";
import { MONTHS, fmtKg, parseDate } from "@/lib/data";
import { capTone, capUse, type CapUse } from "@/lib/inspector";

const COLORS = ["#1F5B3A", "#F08A2C", "#8B7CF6", "#0e7490", "#904e22", "#94A3B8"];

export default function ExtractionCapsPage() {
  const { state, sites, caps } = useInspector();
  const [site, setSite] = useState("");

  const usage = useMemo(
    () => caps.map((c) => capUse(state, c.siteId, c.mineral)).filter((c): c is CapUse => !!c).filter((c) => !site || siteNameOf(sites, c.siteId) === site),
    [state, caps, site, sites],
  );
  const bySite = sites.filter((s) => usage.some((u) => u.siteId === s.id));

  // Official (approved) output per month, for each site with a ceiling.
  const trend = useMemo(() => {
    const ids = new Set(usage.map((u) => u.siteId));
    const approved = state.records.filter((r) => r.status === "Approved" && ids.has(r.siteId));
    const key = (d: string) => {
      const t = new Date(parseDate(d));
      return t.getFullYear() * 12 + t.getMonth();
    };
    const months = [...new Set(approved.map((r) => key(r.date)))].sort((a, b) => a - b).slice(-6);
    const label = (k: number) => `${MONTHS[k % 12]} ${String(Math.floor(k / 12)).slice(2)}`;
    const top = [...ids].map((id) => ({ id, total: approved.filter((r) => r.siteId === id).reduce((n, r) => n + r.quantityKg, 0) })).sort((a, b) => b.total - a.total).slice(0, 2);
    return {
      labels: months.map(label),
      series: top.map((t, i) => ({ name: siteNameOf(sites, t.id), color: COLORS[i], values: months.map((m) => approved.filter((r) => r.siteId === t.id && key(r.date) === m).reduce((n, r) => n + r.quantityKg, 0)) })),
    };
  }, [state.records, usage, sites]);

  const warn = usage.filter((u) => u.pct >= 80 && u.pct < 100).length;
  const reached = usage.filter((u) => u.pct >= 100).length;

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Site Extraction Caps"
        subtitle="Each site's licensed production ceiling, set by the regulator. Only output you have inspected counts as official."
        actions={<FilterSelect label="All sites" options={sites.map((s) => s.name)} value={site} onChange={setSite} />}
      />

      {(warn > 0 || reached > 0) && (
        <Card className="flex flex-wrap items-center gap-3 border-l-4 border-accent px-5 py-4">
          <IconAlertTriangle className="size-6 text-accent" />
          <p className="flex-1 text-[15px]">
            {reached > 0 && <b className="font-semibold text-danger">{reached} cap{reached > 1 ? "s" : ""} reached. </b>}
            {warn > 0 && <>{warn} above the 80% warning. </>}
            Production approvals that would pass the ceiling are refused on-chain, so verify a lower weight or reject them.
          </p>
        </Card>
      )}

      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {bySite.map((s) => {
          const rows = usage.filter((u) => u.siteId === s.id);
          const worst = Math.max(...rows.map((r) => r.pct));
          return (
            <Card key={s.id} className="p-5">
              <CardTitle icon={IconGauge} iconClass="text-[#1F5B3A]" action={<StatusBadge tone={s.status === "Active" ? "success" : "neutral"}>{s.status}</StatusBadge>}>{s.name}</CardTitle>
              <p className="mt-1 text-sm text-ink/60">{s.licence} · {s.district} · peak use {Math.round(worst)}%</p>
              <div className="mt-5 space-y-5">{rows.map((r) => <CapBar key={r.mineral} cap={r} />)}</div>
            </Card>
          );
        })}
      </div>

      <Split cols="xl:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <CardTitle icon={IconChartLine}>Monthly official extraction</CardTitle>
          <p className="mt-1 text-sm text-ink/65">Inspected output per month for your two busiest sites (kg).</p>
          <div className="mt-4">
            {trend.labels.length ? <AreaChart series={trend.series} xLabels={trend.labels} live={false} unit=" kg" height={260} /> : <p className="py-10 text-center text-sm text-ink/60">No approved output yet.</p>}
          </div>
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconInfoCircle} iconClass="text-[#1F5B3A]">How the cap works</CardTitle>
          <ul className="mt-4 space-y-3 text-sm text-ink/80">
            <li><b className="font-medium text-ink">Official output</b> is the verified weight of every shift report you approved (MineSiteRegistry.recordVerifiedExtraction).</li>
            <li><b className="font-medium text-ink">Pending</b> is declared output still waiting in your queue. It does not count until you approve it.</li>
            <li><b className="font-medium text-ink">80%</b> raises a warning to the company and to you. At <b className="font-medium text-ink">100%</b> the contract refuses more extraction until the regulator raises the ceiling.</li>
            <li>Lots registered at a site can never exceed its official extraction (mass balance).</li>
          </ul>
        </Card>
      </Split>

      <Card className="pt-5">
        <div className="px-5"><CardTitle icon={IconGauge}>All ceilings</CardTitle></div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <TH cols={["Site", "Mineral", "Ceiling", "Official", "Pending", "Remaining", "Use"]} />
            <tbody>
              {[...usage].sort((a, b) => b.pct - a.pct).map((u) => {
                const tone = capTone(u.pct);
                return (
                  <tr key={u.siteId + u.mineral} className="border-t border-gray-100">
                    <td className="px-3 py-3.5 font-medium">{siteNameOf(sites, u.siteId)}</td>
                    <td className="px-3 py-3.5">{u.mineral}</td>
                    <td className="px-3 py-3.5">{fmtKg(u.ceiling)}</td>
                    <td className="px-3 py-3.5">{fmtKg(u.official)}</td>
                    <td className="px-3 py-3.5 text-ink/70">{u.pending ? fmtKg(u.pending) : "—"}</td>
                    <td className="px-3 py-3.5">{fmtKg(u.remaining)}</td>
                    <td className="px-3 py-3.5"><StatusBadge tone={tone}>{Math.round(u.pct)}%{tone === "danger" ? " · reached" : tone === "pending" ? " · warning" : ""}</StatusBadge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="h-5" />
      </Card>
    </>
  );
}
