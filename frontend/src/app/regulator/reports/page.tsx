"use client";

import { useState } from "react";
import { IconCertificate, IconDownload, IconFileAnalytics, IconFileSpreadsheet, IconGavel, IconHistory } from "@tabler/icons-react";
import { Card, CardTitle, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast, type BadgeTone } from "@/components/ui";
import { CaseCard, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { TH } from "@/components/widgets";
import { CRUMB, siteNameOf, useRegulator } from "@/components/regulator/common";
import { downloadCSV } from "@/lib/csv";
import { buildPDF } from "@/lib/pdf";
import { fmtKg } from "@/lib/data";
import { shortHash } from "@/lib/inspector";
import { CHECKLIST, REF_PRICE, ROYALTY_RATE, decideRecommendation, fmtDate, fmtWhen, isSenior, massBalance, publishReport, reportStage, startReview, type FieldInspection, type Recommendation, type ReportStage } from "@/lib/regulator";

const stageTone: Record<ReportStage, BadgeTone> = { Submitted: "pending", "Under senior review": "pending", Published: "success" };

const save = (blob: Blob, name: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

export default function StatutoryReportsPage() {
  const { state, me, sites, inspections, directives, quarantines, caps, log, status } = useRegulator();
  const filed = inspections.filter((i) => i.status === "Completed").sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const senior = isSenior(state);
  const [ruling, setRuling] = useState<{ r: Recommendation; approve: boolean } | null>(null);
  const [publishing, setPublishing] = useState<FieldInspection | null>(null);
  const siteIds = new Set(sites.map((x) => x.id));
  const recs = state.rmbRecommendations.filter((r) => siteIds.has(r.siteId) && (senior || r.by === me.name));
  const pending = recs.filter((r) => r.status === "Pending");

  const certificate = (i: FieldInspection) => {
    const site = state.sites.find((s) => s.id === i.siteId)!;
    const lines = [
      `Inspection: ${i.id} (${i.type}, ${i.announced ? "announced" : "unannounced"})`,
      `Site: ${site.name}, ${site.district} · Licence ${site.licence}`,
      `Inspector: ${i.inspector} · ${me.badge}`,
      `Date: ${fmtDate(i.completedAt ?? i.due)}`,
      "",
      ...CHECKLIST.flatMap((s) => [s.section.toUpperCase(), ...s.items.map((it) => `  [${(i.answers[it.id] ?? "-").toUpperCase()}] ${it.label}`), ""]),
      `Readings: CO ${i.readings.gasPpm ?? "-"} ppm · O2 ${i.readings.o2Pct ?? "-"}% · discharge pH ${i.readings.dischargePh ?? "-"}`,
      `Notes: ${i.notes || "-"}`,
      "",
      `Result: ${Object.values(i.answers).includes("fail") ? "NON-COMPLIANT" : "COMPLIANT"}`,
      `Status: ${reportStage(i) === "Published" ? `OFFICIAL · published${i.report?.reviewer ? ` by ${i.report.reviewer}` : ""}` : `NOT YET OFFICIAL · ${reportStage(i)?.toLowerCase()}`}`,
      `Report hash (anchored): ${i.reportHash ?? "-"}`,
    ];
    save(buildPDF(`RMB Inspection Certificate ${i.id}`, lines), `RMB_Inspection_${i.id}.pdf`);
    toast(`Certificate ${i.id} downloaded`);
  };

  const summary = () => {
    const lines = [
      `Inspector: ${me.name} (${me.badge}) · Districts: ${me.districts.join(", ")}`,
      `Generated: ${fmtDate(Date.now())}`,
      "",
      ...sites.map((s) => {
        const open = directives.filter((d) => d.siteId === s.id && d.status !== "Verified").length;
        const insp = inspections.filter((i) => i.siteId === s.id && i.status === "Completed").length;
        return `${s.name} (${s.district}): ${status(s.id)} · ${insp} inspections filed · ${open} open directives`;
      }),
      "",
      `Lots under quarantine: ${quarantines.filter((q) => q.status === "Frozen").map((q) => q.lotId).join(", ") || "none"}`,
    ];
    save(buildPDF("Concession compliance summary", lines), "RMB_compliance_summary.pdf");
    toast("Compliance summary downloaded");
  };

  const reconciliation = () => {
    const rows = caps.map((c) => {
      const b = massBalance(state, c.siteId, c.mineral);
      const due = b.extracted * (REF_PRICE[c.mineral] ?? 0) * (ROYALTY_RATE[c.mineral] ?? 0.04);
      const paid = state.royaltiesPaid.find((r) => r.siteId === c.siteId && r.mineral === c.mineral)?.paidUsd ?? 0;
      return { site: siteNameOf(state.sites, c.siteId), mineral: c.mineral, ceiling: c.ceilingKg, ...b, due, paid };
    });
    downloadCSV("royalty-production-reconciliation", rows, [
      ["Site", (r) => r.site], ["Mineral", (r) => r.mineral], ["Ceiling kg", (r) => r.ceiling], ["Verified extraction kg", (r) => r.extracted], ["Tagged kg", (r) => r.lotted], ["Dispatched kg", (r) => r.dispatched], ["Royalty due USD", (r) => Math.round(r.due)], ["Royalty paid USD", (r) => r.paid],
    ]);
    toast("Reconciliation exported");
  };

  const auditLog = () => {
    downloadCSV("rmb-audit-log", log, [["Entry", (l) => l.id], ["Date", (l) => fmtDate(l.at)], ["Action", (l) => l.action], ["Reference", (l) => l.ref], ["Site", (l) => siteNameOf(state.sites, l.siteId)], ["Inspector", (l) => l.by], ["Note", (l) => l.note], ["Transaction", (l) => l.txHash]]);
    toast("Audit log exported");
  };

  const tiles = [
    { icon: IconFileAnalytics, title: "Compliance summary", text: "Status, inspections and open directives per concession (PDF).", run: summary },
    { icon: IconFileSpreadsheet, title: "Royalty & production reconciliation", text: "Ceiling, verified extraction, tagged, dispatched and royalties (CSV).", run: reconciliation },
    { icon: IconHistory, title: "Regulatory audit log", text: "Every action you signed, with transaction hashes (CSV).", run: auditLog },
  ];

  return (
    <>
      <PageHeader crumb={CRUMB} title="Statutory Reports & Exports" subtitle="Formal inspection certificates for RMB leadership, periodic compliance summaries, royalty reconciliation and exportable audit logs." />

      <Panel icon={IconGavel} title={senior ? "Awaiting your final approval" : "Your recommendations"} count={pending.length} urgent={senior && pending.length > 0}>
        {recs.length === 0 ? (
          <PanelEmpty>{senior ? "No recommendations from field inspectors." : "You have not recommended any suspension, quarantine, lift or reactivation."}</PanelEmpty>
        ) : (
          <div className="grid gap-3 p-5 lg:grid-cols-2">
            {recs.map((r) => (
              <CaseCard
                key={r.id}
                attention={r.status === "Pending" ? "waiting" : undefined}
                title={r.kind}
                id={r.id}
                badge={<StatusBadge tone={r.status === "Approved" ? "success" : r.status === "Rejected" ? "danger" : "pending"}>{r.status === "Pending" ? "Awaiting senior approval" : r.status}</StatusBadge>}
                meta={`${siteNameOf(state.sites, r.siteId)} · recommended by ${r.by} · ${fmtWhen(r.at)}${r.inspectionId ? ` · from ${r.inspectionId}` : ""}`}
                footer={
                  senior && r.status === "Pending" && (
                    <>
                      <button onClick={() => setRuling({ r, approve: true })} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">Approve</button>
                      <button onClick={() => setRuling({ r, approve: false })} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">Reject</button>
                    </>
                  )
                }
              >
                <p className="text-ink/75">{r.summary}</p>
                {r.decision && <p className="mt-1 text-xs text-ink/55">{r.decision.by}: “{r.decision.note}”</p>}
              </CaseCard>
            ))}
          </div>
        )}
      </Panel>

      <div className="grid gap-5 md:grid-cols-3">
        {tiles.map((t) => (
          <Card key={t.title} className="flex flex-col p-5">
            <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-[#1F5B3A]"><t.icon className="size-6" /></span>
            <h3 className="mt-4 font-sans text-lg font-semibold">{t.title}</h3>
            <p className="mt-1 flex-1 text-sm text-ink/70">{t.text}</p>
            <button onClick={t.run} className="mt-4 inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 px-5 py-2.5 text-sm font-medium hover:bg-page"><IconDownload className="size-4" /> Download</button>
          </Card>
        ))}
      </div>

      <Card className="pt-5">
        <div className="px-5"><CardTitle icon={IconCertificate} iconClass="text-[#1F5B3A]">Inspection certificates</CardTitle></div>
        <div className="mt-4 overflow-x-auto">
          {filed.length === 0 ? <Empty>No filed inspections yet.</Empty> : (
            <table className="w-full min-w-[760px] text-left text-[15px]">
              <TH cols={["Inspection", "Site", "Type", "Filed", "Result", "Stage", "Report hash", ""]} />
              <tbody>
                {filed.map((i) => {
                  const fails = Object.values(i.answers).filter((a) => a === "fail").length;
                  return (
                    <tr key={i.id} className="border-t border-gray-100">
                      <td className="px-3 py-3.5 font-medium">{i.id}</td>
                      <td className="px-3 py-3.5">{siteNameOf(state.sites, i.siteId)}</td>
                      <td className="px-3 py-3.5">{i.type}</td>
                      <td className="px-3 py-3.5 text-sm">{fmtDate(i.completedAt ?? i.due)}</td>
                      <td className="px-3 py-3.5">{fails ? <StatusBadge tone="danger">Non-compliant ({fails})</StatusBadge> : <StatusBadge tone="success">Compliant</StatusBadge>}</td>
                      <td className="px-3 py-3.5">
                        {(() => {
                          const st = reportStage(i);
                          return st ? <StatusBadge tone={stageTone[st]}>{st === "Published" ? "Published · official" : st}</StatusBadge> : "—";
                        })()}
                        {i.report?.severe && <span className="mt-0.5 block text-xs text-danger">Severe findings</span>}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs">{i.reportHash ? shortHash(i.reportHash) : "—"}</td>
                      <td className="px-3 py-3.5 text-right">
                        <span className="flex justify-end gap-2">
                          {senior && reportStage(i) === "Submitted" && <button onClick={() => (startReview(i.id), toast(`Review of ${i.id} started`, "info"))} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">Start review</button>}
                          {senior && reportStage(i) === "Under senior review" && <button onClick={() => setPublishing(i)} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">Publish</button>}
                          <button onClick={() => certificate(i)} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"><IconDownload className="size-4" /> PDF</button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="px-5 pt-4 text-xs text-ink/55">Submitted reports are locked and anchored. Severe findings (critical safety failures, CO of 25 ppm or more, or a recommended suspension or quarantine) need a senior regulator to review and publish them; compliant reports publish on submission.</p>
        <p className="px-5 py-4 text-xs text-ink/55">Extraction figures: {caps.length} ceilings in your districts, {fmtKg(caps.reduce((n, c) => n + massBalance(state, c.siteId, c.mineral).extracted, 0))} verified in total.</p>
      </Card>

      {ruling && (
        <Modal title={`${ruling.approve ? "Approve" : "Reject"} ${ruling.r.id}`} subtitle={`${ruling.r.kind} at ${siteNameOf(state.sites, ruling.r.siteId)}, recommended by ${ruling.r.by}. ${ruling.approve ? "Approving makes it take effect now and anchors it." : "The field inspector is told why."}`} onClose={() => setRuling(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const note = String(new FormData(e.currentTarget).get("note") ?? "").trim();
              if (!note) return;
              const res = decideRecommendation(ruling.r.id, ruling.approve, note);
              if (!res.ok) return toast(res.error ?? "Could not decide", "error");
              toast(`${ruling.r.id} ${ruling.approve ? "approved and in effect" : "rejected"}`);
              setRuling(null);
            }}
          >
            <Field label="Ruling note"><textarea name="note" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} placeholder={ruling.approve ? "e.g. Findings confirmed from the gas readings and photos" : "e.g. Re-inspect level 3 before suspending"} /></Field>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setRuling(null)} className="rounded-full border border-gray-200 bg-white px-6 py-3 text-[15px] font-medium hover:bg-page">Cancel</button>
              <button type="submit" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${ruling.approve ? "bg-[#1F5B3A] hover:bg-primary" : "bg-danger hover:bg-red-700"}`}>{ruling.approve ? "Approve" : "Reject"}</button>
            </div>
          </form>
        </Modal>
      )}

      {publishing && (
        <Modal title={`Publish ${publishing.id}`} subtitle="The report becomes the official inspection report and the company is notified." onClose={() => setPublishing(null)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const note = String(new FormData(e.currentTarget).get("note") ?? "").trim();
              const res = publishReport(publishing.id, note);
              if (!res.ok) return toast(res.error ?? "Could not publish", "error");
              toast(`${publishing.id} published as official`);
              setPublishing(null);
            }}
          >
            <Field label="Review note (optional)"><textarea name="note" rows={3} className={`${inputClass} h-auto py-3`} placeholder="e.g. Findings upheld; directive DIR-2026-034 issued" /></Field>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setPublishing(null)} className="rounded-full border border-gray-200 bg-white px-6 py-3 text-[15px] font-medium hover:bg-page">Cancel</button>
              <button type="submit" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Publish as official</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
