"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconDownload, IconFileSpreadsheet, IconFileText } from "@tabler/icons-react";
import { Card, CardTitle, PageHeader, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB } from "@/components/warehouse/common";
import { downloadCSV, downloadFile } from "@/lib/csv";
import { getState, useStore } from "@/lib/store";
import { WH_NAME, daysSince, depositorName, fmtKgDays, inStore, kgFmt, parseDays, rwf } from "@/lib/warehouse";
import { today } from "@/lib/data";

type Report = { key: string; title: string; text: string; pdf: () => void; csv: () => void };

export default function ReportsPage() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState(useSearchParams().get("tab") === "Activity" ? "Activity" : "Reports");
  const reports: Report[] = [
    {
      key: "stock", title: "Stock statement", text: "Every lot in store with owner, bay, weight and days in store.",
      pdf: () => { const x = getState(); downloadFile(`stock-statement.txt`, [`STOCK STATEMENT · ${WH_NAME}`, `As of ${today()}`, "", ...inStore(x).map((l) => `${l.id}  ${l.mineral}  ${kgFmt(l.kg)}  bay ${l.bay}  ${depositorName(x, l.depositorId)}  ${daysSince(l.received)} d  ${l.status}`), "", `Total: ${kgFmt(inStore(x).reduce((n, l) => n + l.kg, 0))}`].join("\n")); },
      csv: () => { const x = getState(); downloadCSV("stock-statement", inStore(x), [["Lot", (l) => l.id], ["Mineral", (l) => l.mineral], ["Grade", (l) => l.grade], ["Kg", (l) => l.kg], ["Bay", (l) => l.bay], ["Owner", (l) => depositorName(x, l.depositorId)], ["Received", (l) => l.received], ["Days", (l) => daysSince(l.received)], ["Status", (l) => l.status]]); },
    },
    {
      key: "moves", title: "Movements", text: "Arrivals and releases with weights, seals and who signed.",
      pdf: () => { const x = getState(); downloadFile("movements.txt", [`MOVEMENTS · ${WH_NAME}`, "", "IN", ...x.whInbound.filter((i) => i.receipt).map((i) => `${i.receipt!.date}  ${i.lotId}  ${kgFmt(i.receipt!.net)}  seal ${i.receipt!.sealSeen}  ${i.status}  by ${i.receipt!.by}`), "", "OUT", ...x.whReleases.filter((r) => r.handover).map((r) => `${r.handover!.date}  ${r.lotId}  ${kgFmt(r.handover!.kg)}  seal ${r.handover!.newSeal}  to ${r.destination}  by ${r.handover!.by}`)].join("\n")); },
      csv: () => { const x = getState(); downloadCSV("movements", [...x.whInbound.filter((i) => i.receipt).map((i) => ({ dir: "In", date: i.receipt!.date, lot: i.lotId, kg: i.receipt!.net, seal: i.receipt!.sealSeen, party: i.transporter, by: i.receipt!.by })), ...x.whReleases.filter((r) => r.handover).map((r) => ({ dir: "Out", date: r.handover!.date, lot: r.lotId, kg: r.handover!.kg, seal: r.handover!.newSeal, party: r.transporter, by: r.handover!.by }))], [["Direction", (r) => r.dir], ["Date", (r) => r.date], ["Lot", (r) => r.lot], ["Kg", (r) => r.kg], ["Seal", (r) => r.seal], ["Transporter", (r) => r.party], ["Signed by", (r) => r.by]]); },
    },
    {
      key: "var", title: "Differences and cases", text: "Weight gaps, broken seals and count variances, with outcomes.",
      pdf: () => { const x = getState(); downloadFile("differences.txt", [`DIFFERENCES AND CASES · ${WH_NAME}`, "", ...x.whCases.map((c) => `${c.id}  ${c.lotId}  ${c.kind}  ${c.status}  opened ${c.opened}\n   ${c.detail}${c.findings ? `\n   Findings: ${c.findings}` : ""}`)].join("\n")); },
      csv: () => downloadCSV("differences", getState().whCases, [["Case", (c) => c.id], ["Lot", (c) => c.lotId], ["Kind", (c) => c.kind], ["Detail", (c) => c.detail], ["Status", (c) => c.status], ["Opened", (c) => c.opened], ["Closed", (c) => c.closed ?? ""], ["Findings", (c) => c.findings ?? ""]]),
    },
    {
      key: "fees", title: "Storage fees", text: "Invoices per depositor: storage, amount, status and payments.",
      pdf: () => { const x = getState(); downloadFile("storage-fees.txt", [`STORAGE FEES · ${WH_NAME}`, "", ...x.whInvoices.map((i) => `${i.id}  ${depositorName(x, i.depositorId)}  ${i.month}  ${fmtKgDays(i.kgDays)}  ${rwf(i.amount)}  ${i.status}`)].join("\n")); },
      csv: () => { const x = getState(); downloadCSV("storage-fees", x.whInvoices, [["Invoice", (i) => i.id], ["Depositor", (i) => depositorName(x, i.depositorId)], ["Period", (i) => i.month], ["Kg-days", (i) => i.kgDays], ["Amount RWF", (i) => i.amount], ["Status", (i) => i.status], ["Paid", (i) => i.paid ?? ""]]); },
    },
    {
      key: "turn", title: "Time to release", text: "How long released lots stayed, from arrival to handover.",
      pdf: () => { const x = getState(); downloadFile("time-to-release.txt", [`TIME TO RELEASE · ${WH_NAME}`, "", ...x.whLots.filter((l) => l.released).map((l) => `${l.id}  ${l.mineral}  ${parseDays(l.received, l.released!)} days`)].join("\n")); },
      csv: () => downloadCSV("time-to-release", getState().whLots.filter((l) => l.released), [["Lot", (l) => l.id], ["Mineral", (l) => l.mineral], ["Received", (l) => l.received], ["Released", (l) => l.released ?? ""], ["Days", (l) => parseDays(l.received, l.released!)]]),
    },
  ];
  return (
    <>
      <PageHeader crumb={CRUMB} title="Reports" subtitle="Generated from live records. PDF for sharing, CSV for spreadsheets." />
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs items={[{ key: "Reports", label: "Reports" }, { key: "Activity", label: "Activity log" }]} value={tab} onChange={setTab} /></div>
        {tab === "Reports" ? (
          <ul className="divide-y divide-gray-100">
            {reports.map((r) => (
              <li key={r.key} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <span className="flex items-start gap-3"><IconFileText className="mt-0.5 size-5 text-[#1F5B3A]" /><span><b className="font-medium">{r.title}</b><span className="block text-sm text-ink/60">{r.text}</span></span></span>
                <span className="flex gap-2">
                  <button onClick={() => (r.pdf(), toast(`${r.title} downloaded`))} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm text-white hover:bg-primary"><IconDownload className="size-4" /> PDF</button>
                  <button onClick={() => (r.csv(), toast(`${r.title} downloaded`))} className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm hover:border-[#1F5B3A]"><IconFileSpreadsheet className="size-4" /> CSV</button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <CardTitle>Every action, newest first</CardTitle>
            <ul className="mt-4 divide-y divide-gray-100 text-sm">
              {s.whActivity.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2.5"><span>{a.text}</span><span className="text-ink/55">{a.date} · {a.by}</span></li>)}
            </ul>
          </div>
        )}
      </Card>
    </>
  );
}
