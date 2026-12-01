"use client";

import { useState } from "react";
import { IconAlertTriangle, IconCash, IconDownload, IconHourglass, IconReceipt2 } from "@tabler/icons-react";
import { PageHeader, StatusBadge, toast } from "@/components/ui";
import { KpiRow, KpiTile, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { CRUMB, DispatcherOnly, useTransport } from "@/components/transporter/common";
import { downloadCSV } from "@/lib/csv";
import { fmtNum } from "@/lib/data";
import { shortHash } from "@/lib/inspector";
import { fmtTime, haulInvoices, recordHaulPayment } from "@/lib/transport";

/**
 * Freight invoices raised automatically when a trip reaches
 * Delivered · Custody released, priced from the hauling agreement, with
 * paid vs pending payouts from the mining company.
 */
export default function InvoicesSettlementsPage() {
  const { state, dispatcher } = useTransport();
  const [nowMs] = useState(() => Date.now());
  if (!dispatcher) return <DispatcherOnly area="Invoices & Settlements" />;

  const invoices = haulInvoices(state, nowMs);
  const sum = (st: string) => invoices.filter((i) => i.status === st).reduce((n, i) => n + i.amountRwf, 0);
  const overdue = invoices.filter((i) => i.status === "Overdue");
  const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Invoices & Settlements"
        subtitle="Freight invoices raised automatically on each blockchain-confirmed delivery, priced from your hauling agreements. Payment terms: net 30."
        actions={
          <button
            onClick={() => {
              downloadCSV("freight-invoices", invoices, [
                ["Invoice", (i) => i.id],
                ["Waybill", (i) => i.waybill],
                ["Agreement", (i) => i.contractId],
                ["Route", (i) => i.route],
                ["Tons", (i) => i.tons.toFixed(3)],
                ["Rate RWF/t", (i) => i.rateRwf],
                ["Amount RWF", (i) => i.amountRwf],
                ["Delivered", (i) => day(i.deliveredAt)],
                ["Due", (i) => day(i.dueAt)],
                ["Proof of delivery", (i) => i.podId],
                ["POD hash", (i) => i.podTx],
                ["Status", (i) => i.status],
                ["Reference", (i) => i.reference ?? ""],
              ]);
              toast("Invoices exported");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] font-medium hover:bg-page"
          >
            <IconDownload className="size-5" /> Export
          </button>
        }
      />

      <KpiRow>
        <KpiTile icon={IconReceipt2} label="Invoices" value={invoices.length} hint="One per delivered trip" />
        <KpiTile icon={IconCash} label="Paid" value={`RWF ${fmtNum(sum("Paid"))}`} hint={`${invoices.filter((i) => i.status === "Paid").length} settled`} />
        <KpiTile icon={IconHourglass} label="Pending" value={`RWF ${fmtNum(sum("Pending"))}`} hint="Within payment terms" />
        <KpiTile icon={IconAlertTriangle} label="Overdue" value={`RWF ${fmtNum(sum("Overdue"))}`} hint={overdue.length ? `${overdue.length} past 30 days` : "Nothing overdue"} alert={overdue.length > 0} />
      </KpiRow>

      <Panel icon={IconReceipt2} title="Freight invoices" count={overdue.length} urgent={overdue.length > 0}>
        {invoices.length === 0 ? (
          <PanelEmpty>No deliveries yet. An invoice is raised automatically when a trip reaches Delivered · Custody released.</PanelEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-head">
                <tr>{["Invoice", "Delivery", "Agreement · rate", "Weight", "Amount", "Delivered", "Due", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id} className="border-t border-gray-100 align-top">
                    <td className="px-4 py-3.5 font-mono text-xs font-medium">{i.id}</td>
                    <td className="max-w-[260px] px-4 py-3.5">
                      <span className="font-mono text-xs">{i.waybill}</span>
                      <span className="block truncate text-xs text-ink/55" title={i.route}>{i.route}</span>
                      <span className="block text-xs text-ink/55" title={i.podTx}>{i.podId} · {shortHash(i.podTx)}</span>
                    </td>
                    <td className="px-4 py-3.5">{i.contractId}<span className="block text-xs text-ink/55">RWF {fmtNum(i.rateRwf)} / t</span></td>
                    <td className="px-4 py-3.5 tabular-nums">{i.tons.toFixed(3)} t</td>
                    <td className="px-4 py-3.5 font-medium tabular-nums">RWF {fmtNum(i.amountRwf)}</td>
                    <td className="px-4 py-3.5">{fmtTime(i.deliveredAt)}</td>
                    <td className="px-4 py-3.5">{day(i.dueAt)}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge tone={i.status === "Paid" ? "success" : i.status === "Overdue" ? "danger" : "pending"}>{i.status}</StatusBadge>
                      {i.reference && <span className="mt-1 block font-mono text-xs text-ink/55">{i.reference} · {i.paidOn}</span>}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {i.status !== "Paid" && (
                        <button onClick={() => (recordHaulPayment(i.tripId), toast(`Demo: payment recorded for ${i.id}`, "info"))} className="rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-ink/70 hover:bg-page">
                          Demo: mark paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-gray-100 px-5 py-3 text-xs text-ink/55">Amount = weight in tons × agreed rate, never below the agreement&apos;s minimum charge. Each invoice cites the delivery&apos;s signed proof of delivery.</p>
      </Panel>
    </>
  );
}
