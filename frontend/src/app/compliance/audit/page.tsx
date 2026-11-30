"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { IconArrowRight, IconBuildingFactory2, IconCheck, IconChartBar, IconCircleCheck, IconHistory, IconLink, IconPick, IconPlus, IconRoute, IconSearch, IconSettings, IconShieldCheck, IconShip, IconTruck, IconX, type Icon as TablerIcon } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Empty, MineralThumb, PageHeader, PrimaryButton, StatusBadge } from "@/components/ui";
import { Donut } from "@/components/ui/charts";
import { GREEN, TH } from "@/components/widgets";
import { CRUMB, caseTone } from "@/components/compliance/common";
import type { AppData } from "@/lib/data";
import { useStore } from "@/lib/store";
import { traceLot } from "@/lib/supply";
import { Split } from "@/components/Split";

const ICON: Record<string, TablerIcon> = { mining: IconPick, logistics: IconTruck, processing: IconSettings, refinery: IconBuildingFactory2, export: IconShip };

/** Shipments, batches and declarations all point back to a lot. */
function lotOf(s: AppData, ref: string) {
  const r = ref.trim().toUpperCase();
  return s.shipments.find((x) => x.id === r)?.lotId ?? s.batches.find((x) => x.id === r)?.lotId ?? s.refinery.find((x) => x.id === r)?.lotId ?? s.declarations.find((x) => x.id === r)?.lotId ?? r;
}

export default function AuditPage() {
  const router = useRouter();
  const q = useSearchParams();
  const s = useStore((x) => x);
  const asked = q.get("lot") ?? "LOT-2026-00481";
  const lotId = lotOf(s, asked);
  const [input, setInput] = useState(asked);
  const [seen, setSeen] = useState(asked);
  if (seen !== asked) {
    setSeen(asked);
    setInput(asked);
  }
  const box = useRef<HTMLInputElement>(null);
  const t = traceLot(s, lotId);
  const go = (v: string) => v.trim() && router.push(`/compliance/audit?lot=${encodeURIComponent(v.trim().toUpperCase())}`);

  const done = t ? t.stages.filter((x) => x.done).length : 0;
  const pct = t ? Math.round((done / t.stages.length) * 100) : 0;
  const lotCases = s.cases.filter((c) => c.ref === lotId || (t && [t.ship[0]?.id, t.batch?.id, t.ref?.id, t.decl?.id].includes(c.ref)));
  const openCases = lotCases.filter((c) => c.status !== "Closed" && c.status !== "Resolved");
  const lotVer = s.verifications.filter((v) => v.ref === lotId || (t && [t.batch?.id, t.decl?.id].includes(v.ref)));
  const days = t && t.stages[0].date && t.stages[4].date ? Math.round((Date.parse(t.stages[4].date) - Date.parse(t.stages[0].date)) / 86_400_000) : null;
  const checks = t
    ? [
        { label: "Documentation", ok: !!t.decl && Object.keys(t.decl.docs).length >= 6 || !t.decl },
        { label: "Quality Standards", ok: t.batch?.status !== "Rejected" && !lotVer.some((v) => v.status === "Rejected") },
        { label: "Regulatory Requirements", ok: !t.decl || t.decl.royaltyPaid || t.decl.status !== "Exported" },
        { label: "Trade Compliance", ok: t.decl?.status !== "Requires Action" && openCases.length === 0 },
      ]
    : [];
  const compliant = checks.length ? Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) : 0;
  const trail = t
    ? [
        ...(t.decl && t.decl.status === "Exported" ? [{ date: t.decl.submitted, action: "Export Confirmed", by: "Trade Officer", detail: `Exported to ${t.decl.destination} (${t.decl.id})` }] : []),
        ...(t.ref?.purity ? [{ date: t.ref.started, action: "Quality Verified", by: "Quality Inspector", detail: `Final quality: ${t.ref.purity}%` }] : []),
        ...(t.ref?.stage === "Refined" ? [{ date: t.ref.started, action: "Refining Completed", by: "Refinery Operator", detail: `Refinery Batch: ${t.ref.id}` }] : []),
        ...(t.batch ? [{ date: t.batch.started, action: `Processing ${t.batch.status}`, by: "Processing Lead", detail: `Batch ${t.batch.id}` }] : []),
        ...t.ship.flatMap((x) => x.history.slice(-2).map((h) => ({ date: h.date, action: `Shipment ${h.status}`, by: x.carrier, detail: `${x.id}${h.note ? ` · ${h.note}` : ""}` }))),
        ...lotVer.map((v) => ({ date: v.decided ?? v.submitted, action: `${v.type} ${v.status.toLowerCase()}`, by: v.decided ? "Auditor" : v.submittedBy, detail: v.id })),
      ]
    : [];

  return (
    <>
      <PageHeader crumb={CRUMB} title="Audit & Traceability" subtitle="Verify the complete history of any mineral across the supply chain." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><PrimaryButton icon={IconPlus} onClick={() => box.current?.focus()}>Track Mineral Lot</PrimaryButton></>} />

      <Split cols="xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <form className="flex gap-3" onSubmit={(e) => (e.preventDefault(), go(input))}>
              <label className="flex h-12 flex-1 items-center gap-3 rounded-2xl border border-gray-200 px-4">
                <IconSearch className="size-5 text-ink/60" />
                <input ref={box} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Lot, shipment, batch or declaration ID" aria-label="Record to trace" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
                {input && <button type="button" aria-label="Clear" onClick={() => setInput("")}><IconX className="size-5 text-ink/60" /></button>}
              </label>
              <button type="submit" className="rounded-full bg-accent px-6 font-medium text-white hover:opacity-90">Trace Mineral</button>
            </form>
          </Card>

          {!t ? (
            <Card className="p-5"><Empty>No records found for {asked}.</Empty></Card>
          ) : (
            <>
              <Card className="p-5">
                <CardTitle icon={IconRoute} iconClass="text-accent" action={<StatusBadge tone={t.complete ? "success" : "pending"}>{t.complete ? "Complete Journey" : "In Progress"}</StatusBadge>}>Mineral Journey</CardTitle>
                <div className="mt-5 flex flex-wrap items-start justify-between gap-y-4">
                  {t.stages.map((st, i) => {
                    const Icon = ICON[st.key];
                    return (
                      <div key={st.key} className="flex flex-1 items-start">
                        <Link href={`/compliance/audit?lot=${t.id}`} className="flex min-w-[96px] flex-1 flex-col items-center text-center">
                          <span className={`grid size-14 place-items-center rounded-full ${st.done ? "bg-primary-soft text-[#1F5B3A]" : "bg-gray-100 text-ink/40"}`}><Icon className="size-6" /></span>
                          <p className="mt-2 text-sm font-medium">{st.label}</p>
                          <p className="flex items-center gap-1 text-xs text-ink/60">{st.done && <IconCircleCheck className="size-3.5 text-[#1F5B3A]" />}{st.date ?? "Pending"}</p>
                        </Link>
                        {i < t.stages.length - 1 && <IconArrowRight className="mt-4 hidden size-5 shrink-0 text-ink/30 sm:block" />}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <div className="flex gap-4 rounded-2xl border border-gray-100 p-4">
                    <MineralThumb size={88} mineral={t.mineral} />
                    <dl className="flex-1 space-y-1.5 text-sm">
                      <p className="font-semibold">Mineral Details</p>
                      {[["Mineral ID", t.id], ["Mineral Type", t.mineral], ["Quantity", `${t.qtyKg} kg`], ["Origin", t.origin]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-ink/60">{k}</dt><dd className="font-medium">{v}</dd></div>)}
                      <div className="flex justify-between gap-3"><dt className="text-ink/60">Current Status</dt><dd><StatusBadge tone={t.complete ? "success" : "pending"}>{t.complete ? "Exported" : t.stages.find((x) => !x.done)?.label}</StatusBadge></dd></div>
                    </dl>
                  </div>
                  <div className="rounded-2xl bg-primary-soft/60 p-4 text-sm">
                    <p className="font-semibold">Journey Summary</p>
                    <ul className="mt-3 space-y-2">
                      <li className="flex items-center gap-2"><IconCircleCheck className="size-5 text-[#1F5B3A]" />Origin to {t.complete ? "export" : "today"}: {days ?? "—"} days</li>
                      <li className="flex items-center gap-2"><IconCircleCheck className={`size-5 ${t.complete ? "text-[#1F5B3A]" : "text-ink/30"}`} />{done} of 5 stages verified</li>
                      <li className="flex items-center gap-2"><IconCircleCheck className={`size-5 ${compliant === 100 ? "text-[#1F5B3A]" : "text-accent"}`} />Compliance: {compliant}%</li>
                    </ul>
                  </div>
                </div>
              </Card>

              <Card className="pt-5">
                <div className="px-5"><CardTitle icon={IconHistory} iconClass="text-accent">Audit Trail</CardTitle></div>
                <div className="mt-4 px-2 pb-4">
                  {trail.length === 0 ? (
                    <Empty>No recorded events yet.</Empty>
                  ) : (
                    <table className="w-full text-left text-sm">
                      <TH cols={["Date", "Action", "Performed By", "Details"]} />
                      <tbody>
                        {trail.map((r, i) => (
                          <tr key={i} className="border-b border-gray-100 last:border-0">
                            <td className="px-3 py-3 text-ink/70">{r.date}</td>
                            <td className="px-3 font-medium">{r.action}</td>
                            <td className="px-3">{r.by}</td>
                            <td className="px-3">{r.detail}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </Card>
            </>
          )}
        </div>

        {t && (
          <div className="min-w-0 space-y-5">
            <Card className="p-5">
              <CardTitle icon={IconChartBar} iconClass="text-[#1F5B3A]">Traceability Overview</CardTitle>
              <div className="mt-4 flex justify-center">
                <Donut size={150} thickness={16} segments={[{ value: pct || 0.001, color: GREEN }, { value: 100 - pct || 0.001, color: "#E5E7EB" }]}>
                  <span><b className="block text-2xl font-semibold">{pct}%</b><span className="text-xs text-ink/60">Traceable</span></span>
                </Donut>
              </div>
              <p className={`mt-4 flex items-center gap-2 rounded-2xl p-3 text-sm ${t.complete ? "bg-primary-soft" : "bg-accent-soft"}`}>
                <IconCheck className="size-5 shrink-0" />{t.complete ? "This mineral lot is fully traceable across all stages." : `${5 - done} stage${5 - done > 1 ? "s" : ""} still to be recorded.`}
              </p>
            </Card>
            <Card className="p-5">
              <CardTitle icon={IconLink} iconClass="text-accent">Related Records</CardTitle>
              <div className="mt-3 divide-y divide-gray-100 text-sm">
                {[["Shipment", t.ship.length, IconTruck], ["Processing Batch", t.batch ? 1 : 0, IconSettings], ["Refinery Batch", t.ref ? 1 : 0, IconBuildingFactory2], ["Export Declaration", t.decl ? 1 : 0, IconShip]].map(([label, n, Icon]) => {
                  const I = Icon as TablerIcon;
                  return (
                    <div key={label as string} className="flex items-center gap-3 py-2">
                      <I className="size-5 text-[#1F5B3A]" />
                      <span className="flex-1">{label as string}</span>
                      <b className="font-semibold">{n as number}</b>
                    </div>
                  );
                })}
              </div>
              {lotCases.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm">
                  {lotCases.map((c) => <li key={c.id}><Link href={`/compliance/cases/${c.id}`} className="flex items-center justify-between gap-2 hover:text-[#1F5B3A]"><span>{c.id} · {c.issue}</span><StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge></Link></li>)}
                </ul>
              )}
            </Card>
            <Card className="p-5">
              <CardTitle icon={IconShieldCheck} iconClass="text-accent">Compliance Status</CardTitle>
              <div className="mt-4 flex flex-wrap items-center gap-5">
                <Donut size={100} thickness={12} segments={[{ value: compliant || 0.001, color: GREEN }, { value: 100 - compliant || 0.001, color: "#E5E7EB" }]}>
                  <span><b className="block text-xl font-semibold">{compliant}%</b><span className="text-xs text-ink/60">Compliant</span></span>
                </Donut>
                <ul className="space-y-2 text-sm">
                  {checks.map((c) => <li key={c.label} className="flex items-center gap-2">{c.ok ? <IconCircleCheck className="size-5 text-[#1F5B3A]" /> : <IconX className="size-5 text-danger" />}{c.label}</li>)}
                </ul>
              </div>
            </Card>
          </div>
        )}
      </Split>
    </>
  );
}
