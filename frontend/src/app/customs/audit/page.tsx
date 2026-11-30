"use client";

import { useMemo, useState } from "react";
import { IconDownload, IconGavel, IconLock, IconScale } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, FilterSelect, Modal, PageHeader, Pagination, StatusBadge, inputClass, toast, usePaged, type BadgeTone } from "@/components/ui";
import { CaseCard } from "@/components/ui/RoleCards";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { CRUMB, StageBadge, useCustoms } from "@/components/customs/common";
import { downloadCSV } from "@/lib/csv";
import { fmtKg, fmtNum } from "@/lib/data";
import { fmtStamp, shortHash } from "@/lib/inspector";
import { placeHold, resolveHold, type CustomsAction } from "@/lib/customs";

const tone = (a: CustomsAction): BadgeTone => (a === "Export cleared" || a === "Border exit" || a === "Inspection passed" || a === "Hold released" ? "success" : a === "Seizure" || a === "Customs hold" || a === "Inspection failed" ? "danger" : a === "Physical inspection" ? "pending" : "neutral");

/** Every customs decision with its hash, plus holds, seizures and border weight variances. */
export default function AuditPage() {
  const { rows, log } = useCustoms();
  const [action, setAction] = useState("");
  const [acting, setActing] = useState<"hold" | "seize" | null>(null);
  const filtered = useMemo(() => log.filter((l) => !action || l.action === action), [log, action]);
  const { rows: page, pager } = usePaged(filtered, 10);
  const held = rows.filter((r) => r.c?.hold && !r.c.hold.result?.passed);
  const variances = rows.filter((r) => r.c?.tagScan).map((r) => ({ r, v: (r.c!.tagScan!.netKg - r.d.qtyKg) / r.d.qtyKg })).filter((x) => Math.abs(x.v) > 0.001);
  const open = rows.filter((r) => r.c && !["Cleared", "Exported", "Seized"].includes(r.stage));

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Customs Audit & Seizure Log"
        subtitle="Immutable record of cleared consignments, holds, seizures and border weight variances, each with its verification hash."
        actions={
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setActing("hold")} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] font-medium hover:bg-page"><IconLock className="size-5" /> Customs hold</button>
            <button onClick={() => setActing("seize")} className="inline-flex items-center gap-2 rounded-full bg-danger px-5 py-3 text-[15px] font-medium text-white hover:bg-red-700"><IconGavel className="size-5" /> Seize consignment</button>
          </div>
        }
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconLock} iconClass="text-danger">Held & seized</CardTitle>
          {held.length === 0 ? <Empty>No consignments held.</Empty> : (
            <ul className="mt-4 space-y-3">
              {held.map(({ d, c, stage }) => (
                <li key={d.id}>
                  <CaseCard
                    attention={stage === "Seized" ? "blocked" : stage === "On hold" ? "waiting" : undefined}
                    title={`${d.mineral} · ${fmtKg(d.qtyKg)}`}
                    id={d.id}
                    badge={<StageBadge stage={stage} />}
                    meta={`${c!.hold!.by} · ${fmtStamp(c!.hold!.at)}${stage === "Seized" ? " · referred to RMB for quarantine" : ""}`}
                    footer={stage === "On hold" && <button onClick={() => (resolveHold(d.id, true, "Hold released after verification"), toast("Hold released"))} className="rounded-full border border-gray-200 px-3 py-1.5 text-sm font-medium hover:bg-page">Release hold</button>}
                  >
                    <p className="text-ink/75">{c!.hold!.reason}</p>
                  </CaseCard>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconScale} iconClass="text-accent">Weight variances at the border</CardTitle>
          {variances.length === 0 ? <Empty>No variances recorded.</Empty> : (
            <ul className="mt-4 divide-y divide-gray-100 text-sm">
              {variances.map(({ r, v }) => (
                <li key={r.d.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span><b className="font-medium">{r.d.id}</b> <span className="text-ink/60">· declared {fmtNum(r.d.qtyKg, 1)} kg, weighed {fmtNum(r.c!.tagScan!.netKg, 1)} kg</span></span>
                  <StatusBadge tone={Math.abs(v) > 0.02 ? "danger" : Math.abs(v) > 0.005 ? "pending" : "success"}>{v >= 0 ? "+" : ""}{(v * 100).toFixed(2)}%</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5">
          <CardTitle icon={IconGavel}>Decision log</CardTitle>
          <div className="flex gap-3">
            <FilterSelect label="All actions" options={[...new Set(log.map((l) => l.action))]} value={action} onChange={setAction} />
            <button onClick={() => (downloadCSV("customs-audit-log", filtered, [["Entry", (l) => l.id], ["Time", (l) => fmtStamp(l.at)], ["Action", (l) => l.action], ["Declaration", (l) => l.declId], ["Lot", (l) => l.lotId], ["Officer", (l) => l.by], ["Note", (l) => l.note], ["Hash", (l) => l.txHash]]), toast("Log exported"))} className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm hover:bg-page"><IconDownload className="size-4" /> Export</button>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          {filtered.length === 0 ? <Empty>No entries.</Empty> : (
            <table className="w-full min-w-[900px] text-left text-[15px]">
              <TH cols={["Time", "Action", "Declaration · lot", "Officer", "Note", "Verification hash"]} />
              <tbody>
                {page.map((l) => (
                  <tr key={l.id} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3.5 text-sm">{fmtStamp(l.at)}<span className="block text-xs text-ink/55">{l.id}</span></td>
                    <td className="px-3 py-3.5"><StatusBadge tone={tone(l.action)}>{l.action}</StatusBadge></td>
                    <td className="px-3 py-3.5 text-sm">{l.declId}<span className="block text-ink/60">{l.lotId}</span></td>
                    <td className="px-3 py-3.5 text-sm">{l.by}</td>
                    <td className="max-w-[320px] px-3 py-3.5 text-sm text-ink/75">{l.note}</td>
                    <td className="px-3 py-3.5 font-mono text-xs" title={l.txHash}>{shortHash(l.txHash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="entries" />
      </Card>

      {acting && (
        <Modal
          title={acting === "seize" ? "Seize consignment" : "Place customs hold"}
          subtitle={acting === "seize" ? "Places a customs hold on-chain (placeCustomsHold) and refers the lot to RMB, which can freeze it (regulatory quarantine)." : "Places a customs hold on-chain (placeCustomsHold): the contract refuses release and exit until you lift it."}
          onClose={() => setActing(null)}
          footer={<><CancelButton onClick={() => setActing(null)} /><button type="submit" form="hold-form" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${acting === "seize" ? "bg-danger" : "bg-[#1F5B3A]"}`}>{acting === "seize" ? "Seize" : "Place hold"}</button></>}
        >
          <form
            id="hold-form"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              if (!v.decl || !v.reason.trim()) return;
              placeHold(v.decl, acting === "seize" ? "Seizure" : "Customs hold", v.reason.trim());
              toast(acting === "seize" ? `${v.decl} seized; RMB notified` : `${v.decl} on customs hold`, "info");
              setActing(null);
            }}
          >
            <Field label="Consignment"><Select name="decl" required defaultValue={open[0]?.d.id}>{open.map((r) => <option key={r.d.id} value={r.d.id}>{r.d.id} · {r.d.mineral} · {fmtKg(r.d.qtyKg)}</option>)}</Select></Field>
            <Field label="Grounds"><textarea name="reason" required rows={3} className={`${inputClass} h-auto py-3`} placeholder={acting === "seize" ? "e.g. Untagged bags found mixed into the consignment" : "e.g. Unpaid export levy; weight 3% above declaration"} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
