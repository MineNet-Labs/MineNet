"use client";

import { useState } from "react";
import { IconCoin, IconReceipt, IconScale } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { KpiTile } from "@/components/ui/RoleCards";
import { TH } from "@/components/widgets";
import { CRUMB, StageBadge, useCustoms } from "@/components/customs/common";
import { fmtKg, fmtNum } from "@/lib/data";
import { ROYALTY } from "@/lib/supplyData";
import { UNDERVALUE, VALUATION_USD, valuationUsd, verifyReceipt } from "@/lib/customs";

/** RRA declaration status, valuation from the assay grade and reference prices, royalty and payment receipts. */
export default function ValuationPage() {
  const { rows } = useCustoms();
  const [receiptFor, setReceiptFor] = useState<string | null>(null);
  const list = rows.filter((r) => r.c);
  const open = list.filter((r) => !["Cleared", "Exported"].includes(r.stage));
  const royaltyDue = open.filter((r) => !r.d.royaltyPaid);
  const noReceipt = open.filter((r) => !r.c!.rra.receipt);
  const under = list.filter((r) => r.d.valueUsd < valuationUsd(r.d) * UNDERVALUE);

  return (
    <>
      <PageHeader crumb={CRUMB} title="Royalties, Export Taxes & RRA Valuation" subtitle="Confirm statutory royalties and customs payments before cargo is released. Valuation uses the official assay grade and the reference metal price; declared values well below it are flagged." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <KpiTile icon={IconCoin} label="Royalty unpaid" value={royaltyDue.length} hint={`USD ${fmtNum(royaltyDue.reduce((s, r) => s + valuationUsd(r.d) * (ROYALTY[r.d.mineral] ?? 0.04), 0))} due`} alert={royaltyDue.length > 0} />
        <KpiTile icon={IconReceipt} label="RRA receipt missing" value={noReceipt.length} hint="Blocks release" alert={noReceipt.length > 0} />
        <KpiTile icon={IconScale} label="Possibly under-valued" value={under.length} hint={`Below ${UNDERVALUE * 100}% of valuation`} />
      </div>

      <Card className="pt-5">
        <div className="overflow-x-auto">
          {list.length === 0 ? <Empty>No declarations.</Empty> : (
            <table className="w-full min-w-[1100px] text-left text-[15px]">
              <TH cols={["Declaration", "RRA declaration", "Assay · weight", "Reference price", "Valuation", "Declared value", "Royalty (RMB)", "RRA receipt", "Stage"]} />
              <tbody>
                {list.map(({ d, c, stage }) => {
                  const val = valuationUsd(d);
                  const ratio = val ? d.valueUsd / val : 1;
                  const rate = ROYALTY[d.mineral] ?? 0.04;
                  const assay = c!.certs.find((x) => x.kind === "Assay certificate")?.grade;
                  const done = ["Cleared", "Exported"].includes(stage);
                  return (
                    <tr key={d.id} className="border-t border-gray-100">
                      <td className="px-3 py-3.5 font-medium">{d.id}<span className="block text-xs font-normal text-ink/60">{d.mineral} · {d.lotId}</span></td>
                      <td className="px-3 py-3.5 font-mono text-xs">{c!.rra.declNo}<span className="block font-sans text-ink/60">{c!.rra.receipt ? "Assessed & paid" : "Registered, unpaid"}</span></td>
                      <td className="px-3 py-3.5 text-sm">{assay ? `${assay}%` : "—"} · {fmtKg(d.qtyKg)}</td>
                      <td className="px-3 py-3.5 text-sm">USD {fmtNum(VALUATION_USD[d.mineral] ?? 0)}/kg</td>
                      <td className="px-3 py-3.5 text-sm">USD {fmtNum(val)}</td>
                      <td className="px-3 py-3.5 text-sm">USD {fmtNum(d.valueUsd)}{ratio < UNDERVALUE && <span className="mt-1 block"><StatusBadge tone="pending">{Math.round(ratio * 100)}% of valuation</StatusBadge></span>}</td>
                      <td className="px-3 py-3.5 text-sm">{(rate * 100).toFixed(0)}% · USD {fmtNum(val * rate)}<span className="mt-1 block">{d.royaltyPaid ? <StatusBadge tone="success">Paid</StatusBadge> : <StatusBadge tone="danger">Unpaid</StatusBadge>}</span></td>
                      <td className="px-3 py-3.5 text-sm">
                        {c!.rra.receipt ? <span className="font-mono text-xs">{c!.rra.receipt}</span> : done ? "—" : <button onClick={() => setReceiptFor(d.id)} className="rounded-full border border-gray-200 px-3 py-1.5 text-sm font-medium hover:bg-page">Verify receipt</button>}
                      </td>
                      <td className="px-3 py-3.5"><StageBadge stage={stage} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="px-5 py-4 text-xs text-ink/55">Royalty rates and reference prices shown are demo values. Royalties are paid to RMB by the exporter; customs only checks the receipt.</p>
      </Card>

      {receiptFor && (
        <Modal title={`Verify RRA receipt · ${receiptFor}`} subtitle="Match the receipt number against the RRA payment system before release." onClose={() => setReceiptFor(null)} footer={<><CancelButton onClick={() => setReceiptFor(null)} /><button type="submit" form="rcpt" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Verify</button></>}>
          <form id="rcpt" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get("r") ?? "").trim().toUpperCase(); if (!/^RRA-RCPT-\d{5}$/.test(v)) return toast("Receipt numbers look like RRA-RCPT-12345", "error"); verifyReceipt(receiptFor, v); toast("Receipt verified"); setReceiptFor(null); }}>
            <Field label="Receipt number" hint="Format RRA-RCPT-12345"><input name="r" required autoFocus className={`${inputClass} font-mono`} placeholder="RRA-RCPT-" /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
