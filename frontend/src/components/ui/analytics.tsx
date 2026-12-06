"use client";

// Advanced MineNet analytics: supply-chain Sankey (d3-sankey), radial gauges,
// heatmap and funnel (ApexCharts). Each draws exactly the values it is given.

import type { ApexOptions } from "apexcharts";
import { Chart } from "./charts";

const GREEN = "#1F5B3A";
const ORANGE = "#E8792B";
const FONT = "Public Sans Variable, sans-serif";

const base: ApexOptions = {
  chart: {
    toolbar: { show: false },
    fontFamily: FONT,
    animations: { enabled: true, speed: 600, dynamicAnimation: { enabled: true, speed: 700 } },
  },
  dataLabels: { enabled: false },
  legend: { show: false },
};

export { SupplyChainSankey } from "./SupplyChainSankey";

/* ------------------------------------------------------ radial gauges */

/** Concentric radial gauges, e.g. verification / inspection pass / licence compliance. */
export function ComplianceGauges({
  items,
  height = 260,
}: {
  items: { label: string; value: number; color: string }[];
  height?: number;
}) {
  const values = items.map((i) => i.value);

  const options: ApexOptions = {
    ...base,
    labels: items.map((i) => i.label),
    colors: items.map((i) => i.color),
    plotOptions: {
      radialBar: {
        hollow: { size: "38%" },
        track: { background: "#F1F2F6", margin: 6 },
        dataLabels: {
          name: { fontSize: "13px", color: "#6B7280", offsetY: 18 },
          value: { fontSize: "24px", fontWeight: 700, color: "#111827", offsetY: -14, formatter: (v) => `${v}%` },
          total: {
            show: true,
            label: "Average",
            color: "#6B7280",
            formatter: (w) =>
              `${Math.round((w.globals.seriesTotals as number[]).reduce((a, b) => a + b, 0) / items.length)}%`,
          },
        },
      },
    },
    stroke: { lineCap: "round" },
  };

  return <Chart type="radialBar" height={height} options={options} series={values} />;
}

/* ------------------------------------------------------------ heatmap */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Extraction per site and weekday (kg): `rows[i].kg[d]` for Mon…Sun. */
export function ExtractionHeatmap({
  rows,
  height = 280,
}: {
  rows: { site: string; kg: number[] }[];
  height?: number;
}) {

  const options: ApexOptions = {
    ...base,
    plotOptions: {
      heatmap: {
        radius: 6,
        enableShades: false,
        colorScale: {
          ranges: [
            { from: 0, to: 40, color: "#E6EFE8", name: "Low" },
            { from: 41, to: 80, color: "#93BEA2", name: "Medium" },
            { from: 81, to: 120, color: "#4F8A66", name: "High" },
            { from: 121, to: 9999, color: GREEN, name: "Peak" },
          ],
        },
      },
    },
    stroke: { width: 3, colors: ["#fff"] },
    legend: { show: true, position: "bottom", fontSize: "13px", markers: { shape: "square" } },
    xaxis: { categories: DAYS, axisBorder: { show: false }, axisTicks: { show: false }, labels: { style: { fontSize: "13px" } } },
    yaxis: { labels: { style: { fontSize: "13px" } } },
    tooltip: { y: { formatter: (v) => `${v} kg` } },
  };

  // Apex draws heatmap rows bottom-up; reverse so the first site is on top.
  const series = rows.map((r) => ({ name: r.site, data: r.kg })).reverse();
  return <Chart type="heatmap" height={height} options={options} series={series} />;
}

/* ------------------------------------------------------------- funnel */

/** Inspection pipeline funnel: requested, scheduled, inspected, passed. */
export function InspectionFunnel({
  stages,
  height = 280,
}: {
  stages: { label: string; value: number }[];
  height?: number;
}) {
  const values = stages.map((s) => s.value);

  const options: ApexOptions = {
    ...base,
    colors: [GREEN, "#2F6E4A", "#4F8A66", ORANGE, "#D0630B"],
    plotOptions: {
      bar: { horizontal: true, isFunnel: true, distributed: true, borderRadius: 6, barHeight: "82%" },
    },
    dataLabels: {
      enabled: true,
      formatter: (v, opt) => `${stages[opt?.dataPointIndex ?? 0]?.label}: ${v}`,
      style: { fontSize: "13px", fontWeight: 500 },
      dropShadow: { enabled: false },
    },
    xaxis: { categories: stages.map((s) => s.label) },
    yaxis: { labels: { show: false } },
    grid: { show: false },
    tooltip: { y: { formatter: (v) => `${v} lots` } },
  };

  return <Chart type="bar" height={height} options={options} series={[{ name: "Lots", data: values }]} />;
}
