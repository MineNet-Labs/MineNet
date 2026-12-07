"use client";

import { IconCash, IconDownload, IconFileInvoice, IconReceipt2, IconTruck, IconUsersGroup } from "@tabler/icons-react";
import { GROUP_INSURER } from "@/lib/coverData";
import { PageHeader, StatusBadge, toast } from "@/components/ui";
import { KpiRow, KpiTile, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { useInsurer } from "@/components/insurer/common";
import { confirmAction } from "@/components/ui/Confirm";
import { downloadCSV } from "@/lib/csv";
import { fmtNum } from "@/lib/data";
import { siteName } from "@/lib/store";
import { TRANSIT_RATE, UNDERGROUND, currentBill, issueInvoice, markInvoicePaid, workerPremium } from "@/lib/cover";

/**
 * Monthly premium bills matched to the verified worker roster and the transit
 * certificates actually issued, so the company pays for what is insured, not
 * for what it declared.
 */
export default function PremiumsBillingPage() {
  const { state, me } = useInsurer();
  const bill = currentBill(state);
  const invoices = state.premiumInvoices.filter((i) => i.insurerId === me.id);
  const issued = invoices.some((i) => i.month === bill.month);
  const unpaid = invoices.filter((i) => i.status === "Issued");
  const underground = bill.workers.filter((w) => UNDERGROUND.has(w.category)).length;
  const bySite = [...new Set(bill.workers.map((w) => w.siteId))].map((id) => {
    const ws = bill.workers.filter((w) => w.siteId === id);
    return { id, count: ws.length, rwf: ws.reduce((n, w) => n + workerPremium(w), 0) };
  });

  if (me.id !== GROUP_INSURER) {
    return (
      <>
        <PageHeader title="Premiums & Billing" subtitle="Monthly premium bills for your group policies." />
        <Panel icon={IconReceipt2} title="No group policies">
          <PanelEmpty>{me.name} has no group worker or transit cover to bill yet.</PanelEmpty>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Premiums & Billing"
        subtitle={`${bill.month} bill for ${state.org.name}, matched to the verified roster and the shipments actually insured. Offboarded workers drop out after the cycle they leave in.`}
        actions={
          <button
            disabled={issued}
            onClick={async () => {
              if (!(await confirmAction({ title: `Issue the ${bill.month} invoice?`, message: `${bill.workers.length} insured workers (RWF ${fmtNum(bill.workerPremiumRwf)}) and ${bill.certs.length} transit certificates (USD ${fmtNum(bill.transitPremiumUsd)}). The company is notified.`, confirmLabel: "Issue invoice" }))) return;
              issueInvoice();
              toast(`Invoice for ${bill.month} issued`);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40"
          >
            <IconFileInvoice className="size-5" /> {issued ? "Invoice issued" : `Issue ${bill.month} invoice`}
          </button>
        }
      />

      <KpiRow>
        <KpiTile icon={IconUsersGroup} label="Insured workers" value={bill.workers.length} hint={`${underground} underground · ${bill.workers.length - underground} surface`} href="/insurer/roster" />
        <KpiTile icon={IconCash} label="Worker premium" value={`RWF ${fmtNum(bill.workerPremiumRwf)}`} hint="This month" />
        <KpiTile icon={IconTruck} label="Transit premium" value={`USD ${fmtNum(bill.transitPremiumUsd)}`} hint={`${bill.certs.length} certificates · ${(TRANSIT_RATE * 100).toFixed(2)}% of sum insured`} />
        <KpiTile icon={IconReceipt2} label="Unpaid invoices" value={unpaid.length} hint={unpaid.length ? "Waiting for the company" : "All settled"} alert={unpaid.length > 0} />
      </KpiRow>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel icon={IconUsersGroup} title="Worker cover by site">
          {bySite.length === 0 ? (
            <PanelEmpty>No insured workers this cycle.</PanelEmpty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {bySite.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="font-medium">{siteName(state, x.id)}</span>
                  <span className="tabular-nums text-ink/70">
                    {x.count} workers · <b className="font-medium text-ink">RWF {fmtNum(x.rwf)}</b>
                  </span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 bg-page/60 px-5 py-3 text-sm font-semibold">
                <span>Total</span>
                <span className="tabular-nums">RWF {fmtNum(bill.workerPremiumRwf)}</span>
              </li>
            </ul>
          )}
          <p className="border-t border-gray-100 px-5 py-3 text-xs text-ink/55">RWF 4,500 a month for underground roles, RWF 2,500 for surface roles.</p>
        </Panel>

        <Panel icon={IconTruck} title="Transit and lot cover this month">
          <ul className="divide-y divide-gray-100">
            {bill.certs.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="min-w-0">
                  <b className="block font-mono text-xs font-medium">{c.id} · {c.waybill}</b>
                  <span className="block truncate text-ink/55">{c.route}</span>
                </span>
                <span className="shrink-0 tabular-nums">USD {fmtNum(c.premiumUsd)}</span>
              </li>
            ))}
            {bill.lots.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span><b className="font-medium">{p.id}</b> <span className="text-ink/55">· {p.cover} cover on {p.lotId}</span></span>
                <span className="tabular-nums">{p.currency} {fmtNum(p.premium)}</span>
              </li>
            ))}
            {bill.certs.length + bill.lots.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink/55">Nothing shipped or stored under cover this month.</li>}
          </ul>
        </Panel>
      </div>

      <Panel icon={IconFileInvoice} title="Issued invoices" count={unpaid.length} urgent={unpaid.length > 0}>
        {invoices.length === 0 ? (
          <PanelEmpty>No invoices yet. Issue this month&apos;s bill when the cycle closes.</PanelEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-head">
                <tr>{["Invoice", "Period", "Workers", "Worker premium", "Transit", "Lot cover", "Issued", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id} className="border-t border-gray-100">
                    <td className="px-4 py-3 font-medium">{i.id}</td>
                    <td className="px-4">{i.month}</td>
                    <td className="px-4 tabular-nums">{i.workers}</td>
                    <td className="px-4 tabular-nums">RWF {fmtNum(i.workerPremiumRwf)}</td>
                    <td className="px-4 tabular-nums">USD {fmtNum(i.transitPremiumUsd)} <span className="text-xs text-ink/55">({i.transits})</span></td>
                    <td className="px-4 tabular-nums">USD {fmtNum(i.lotPremiumUsd)}</td>
                    <td className="px-4">{i.issued}</td>
                    <td className="px-4">{i.status === "Paid" ? <StatusBadge tone="success">Paid {i.paid}</StatusBadge> : <StatusBadge tone="pending">Issued</StatusBadge>}</td>
                    <td className="px-4 text-right">
                      <span className="flex justify-end gap-2">
                        <button
                          onClick={() =>
                            downloadCSV(`${i.id}-workers`, bill.workers, [
                              ["Worker", (w) => w.id],
                              ["Name", (w) => w.name],
                              ["Site", (w) => siteName(state, w.siteId)],
                              ["Role", (w) => w.category],
                              ["Premium RWF", (w) => workerPremium(w)],
                            ])
                          }
                          aria-label={`Download roster for ${i.id}`}
                          className="grid size-9 place-items-center rounded-full border border-gray-200 hover:bg-page"
                        >
                          <IconDownload className="size-4" />
                        </button>
                        {i.status === "Issued" && (
                          <button onClick={() => (markInvoicePaid(i.id), toast(`Demo: ${i.id} marked paid`, "info"))} className="rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-ink/70 hover:bg-page">
                            Demo: mark paid
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
