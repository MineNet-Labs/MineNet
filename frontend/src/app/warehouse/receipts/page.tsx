"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconLock, IconReceipt } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, FilterSelect, Modal, PageHeader, StatCard, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { CRUMB, StatusBadge, TH, receiptTone } from "@/components/warehouse/common";
import { useStore } from "@/lib/store";
import { depositorName, kgFmt, lotValueUsd, pledgeReceipt, unpledgeReceipt, usd, type WhReceipt } from "@/lib/warehouse";

export default function ReceiptsPage() {
  const q = useSearchParams().get("q") ?? "";
  const s = useStore((x) => x);
  const [status, setStatus] = useState("");
  const [pledge, setPledge] = useState<WhReceipt | null>(null);
  const rows = s.whReceipts.filter((w) => (!status || w.status === status) && (!q || w.id === q));
  const value = (w: WhReceipt) => { const l = s.whLots.find((x) => x.id === w.lotId); return l ? lotValueUsd({ mineral: l.mineral, kg: w.kg }) : 0; };
  return (
    <>
      <PageHeader crumb={CRUMB} title="Warehouse Receipts" subtitle="A title document for every stored lot, recorded on-chain. Issued on receiving, closed on release; pledged receipts block release." />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon={IconReceipt} tone="green" label="Active" value={s.whReceipts.filter((w) => w.status === "Active").length} deltaDir="none" delta="" note="free to trade" spark={[3, 4, 4, 5, 5, 5, 6]} />
        <StatCard icon={IconLock} tone="orange" label="Pledged" value={s.whReceipts.filter((w) => w.status === "Pledged").length} deltaDir="none" delta="" note="loan collateral" spark={[0, 1, 1, 1, 1, 1, 1]} />
        <StatCard icon={IconReceipt} tone="gray" label="Value under receipt" value={usd(s.whReceipts.filter((w) => w.status === "Active" || w.status === "Pledged").reduce((n, w) => n + value(w), 0))} deltaDir="none" delta="" note="reference prices" spark={[4, 5, 5, 6, 6, 7, 7]} />
      </div>
      <Card className="pt-5">
        <div className="flex justify-end px-5"><FilterSelect label="All statuses" options={["Active", "Pledged", "Released", "Cancelled"]} value={status} onChange={setStatus} /></div>
        <div className="mt-3 px-2 pb-3">
          {rows.length === 0 ? <Empty>No receipts.</Empty> : (
            <table className="w-full text-left text-sm">
              <TH cols={["Receipt", "Lot", "Holder", "Quantity", "Value", "On-chain", "Status", ""]} />
              <tbody>
                {rows.map((w) => (
                  <tr key={w.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">{w.id}<span className="block text-xs font-normal text-ink/60">issued {w.issued}</span></td>
                    <td className="px-3"><Link href={`/warehouse/stock/${w.lotId}`} className="hover:text-[#1F5B3A]">{w.lotId}</Link></td>
                    <td className="px-3">{depositorName(s, w.depositorId)}{w.lender && <span className="block text-xs text-accent">pledged to {w.lender}</span>}</td>
                    <td className="px-3">{kgFmt(w.kg)}</td>
                    <td className="px-3">{usd(value(w))}</td>
                    <td className="px-3 font-mono text-xs text-ink/60">{w.tx}</td>
                    <td className="px-3"><StatusBadge tone={receiptTone[w.status]}>{w.status}</StatusBadge></td>
                    <td className="px-3 text-right">
                      {w.status === "Active" && <button onClick={() => setPledge(w)} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs hover:border-[#1F5B3A]">Record pledge</button>}
                      {w.status === "Pledged" && <button onClick={async () => { if (await confirmAction({ title: `Lift the pledge on ${w.id}?`, message: `Only when ${w.lender} confirms the loan is repaid. The lot can then be released.`, confirmLabel: "Lift pledge" })) { unpledgeReceipt(w.id); toast("Pledge lifted"); } }} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs hover:border-[#1F5B3A]">Loan repaid</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {pledge && (
        <Modal title={`Pledge ${pledge.id}`} subtitle="The owner borrows against this lot. It can't leave until the lender confirms repayment." onClose={() => setPledge(null)} footer={<><CancelButton onClick={() => setPledge(null)} /><SubmitButton form="pledge">Record pledge</SubmitButton></>}>
          <form id="pledge" onSubmit={(e) => { const v = formValues(e); pledgeReceipt(pledge.id, v.lender); toast(`${pledge.id} pledged to ${v.lender}`); setPledge(null); }}>
            <Field label="Lender"><input name="lender" required placeholder="e.g. Bank of Kigali" className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
