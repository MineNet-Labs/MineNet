"use client";

import { useState } from "react";
import { IconAlertTriangle, IconCash, IconFileInvoice, IconReceipt } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, RowMenu, StatCard, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { confirmAction } from "@/components/ui/Confirm";
import { CRUMB, StatusBadge, TH, invoiceTone, permHint, useCan } from "@/components/warehouse/common";
import { downloadFile } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { WH_NAME, attempt, depositorName, fmtKgDays, issueInvoices, markPaid, remind, rwf, waive, type WhInvoice } from "@/lib/warehouse";

const TABS = ["Unpaid", "Overdue", "Paid", "Waived"] as const;

export default function BillingPage() {
  const s = useStore((x) => x);
  const canFees = useCan("fees");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Unpaid");
  const rows = s.whInvoices.filter((i) => i.status === tab);
  const sum = (st: string) => s.whInvoices.filter((i) => i.status === st).reduce((n, i) => n + i.amount, 0);
  const pdf = (i: WhInvoice) =>
    downloadFile(`${i.id}.txt`, [`STORAGE INVOICE ${i.id}`, "", `From: ${WH_NAME}`, `To: ${depositorName(s, i.depositorId)}`, `Period: ${i.month}`, `Storage: ${fmtKgDays(i.kgDays)}`, `Amount: ${rwf(i.amount)}`, `Issued: ${i.issued}`, `Due: ${i.due}`, `Status: ${i.status}${i.paid ? ` on ${i.paid}` : ""}`, "", "Pay to the warehouse wallet. Releases are blocked while fees are owed."].join("\n"));
  return (
    <>
      <PageHeader crumb={CRUMB} title="Storage Fees" subtitle="Daily rate per kg for each depositor. Invoices, reminders and overdue marking run by themselves; unpaid fees block releases."
        actions={<PrimaryButton icon={IconFileInvoice} disabled={!canFees} title={!canFees ? permHint("fees") : undefined} onClick={() => { const e = attempt(issueInvoices); if (e) toast(e, "error"); else toast("This month's invoices issued"); }}>Issue this month&apos;s invoices</PrimaryButton>} />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon={IconReceipt} tone="orange" label="Unpaid" value={rwf(sum("Unpaid"))} deltaDir="none" delta="" note="not yet due" spark={[3, 4, 3, 4, 4, 5, 4]} />
        <StatCard icon={IconAlertTriangle} tone="gray" label="Overdue" value={rwf(sum("Overdue"))} deltaDir="none" delta="" note="blocking releases" spark={[1, 1, 2, 1, 2, 2, 2]} />
        <StatCard icon={IconCash} tone="green" label="Collected" value={rwf(sum("Paid"))} deltaDir="none" delta="" note="in the warehouse wallet" spark={[3, 4, 5, 5, 6, 6, 7]} />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs items={TABS.map((t) => ({ key: t, label: t }))} value={tab} onChange={(k) => setTab(k as typeof tab)} /></div>
        <div className="px-2 pt-2 pb-3">
          {rows.length === 0 ? <Empty>No {tab.toLowerCase()} invoices.</Empty> : (
            <table className="w-full text-left text-sm">
              <TH cols={["Invoice", "Depositor", "Period", "Storage", "Amount", "Due", "Status", ""]} />
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">{i.id}</td>
                    <td className="px-3">{depositorName(s, i.depositorId)}</td>
                    <td className="px-3">{i.month}</td>
                    <td className="px-3">{fmtKgDays(i.kgDays)}</td>
                    <td className="px-3 font-medium">{rwf(i.amount)}</td>
                    <td className="px-3">{i.paid ? `paid ${i.paid}` : i.due}{i.reminders > 0 && !i.paid && <span className="block text-xs text-ink/55">{i.reminders} reminder{i.reminders > 1 ? "s" : ""} sent</span>}</td>
                    <td className="px-3"><StatusBadge tone={invoiceTone[i.status]}>{i.status}</StatusBadge></td>
                    <td className="px-3 text-right">
                      <RowMenu items={[
                        { label: "Download invoice (PDF)", onClick: () => pdf(i) },
                        ...(i.status === "Unpaid" || i.status === "Overdue" ? [
                          { label: "Mark as paid", onClick: () => (markPaid(i.id), toast(`${i.id} paid`)) },
                          { label: "Send reminder", onClick: () => (remind(i.id), toast("Reminder sent")) },
                          ...(canFees ? [{ label: "Waive", danger: true, onClick: async () => { if (await confirmAction({ title: `Waive ${i.id}?`, message: `${rwf(i.amount)} owed by ${depositorName(s, i.depositorId)} is written off.`, confirmLabel: "Waive", tone: "danger" })) { waive(i.id); toast("Invoice waived", "info"); } } }] : []),
                        ] : []),
                      ]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </>
  );
}
