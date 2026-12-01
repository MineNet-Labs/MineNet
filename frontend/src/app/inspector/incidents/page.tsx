"use client";

import { useCallback, useState } from "react";
import { IconAlertOctagon, IconFirstAidKit, IconSignature } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { KpiRow, KpiTile } from "@/components/ui/RoleCards";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, siteNameOf, useInspector } from "@/components/inspector/common";
import { fmtStamp, saveIncidentInvestigation } from "@/lib/inspector";
import type { Incident } from "@/lib/data";
import { useQueryParam } from "@/lib/useQueryParam";

const sevTone = { High: "danger", Medium: "pending", Low: "neutral" } as const;

/**
 * Accident and hazard reports at the inspector's sites. The inspector
 * investigates (root cause, medical follow-up) and signs off; the signed
 * report goes to the company and to the RMB regulator.
 */
export default function InspectorIncidentsPage() {
  const { state, incidents } = useInspector();
  const [tab, setTab] = useState("open");
  const [q, setQ] = useState("");
  const [review, setReview] = useState<Incident | null>(null);
  useQueryParam("q", useCallback((v: string) => (setQ(v.toUpperCase()), setTab("all")), []));
  const reviewOf = (id: string) => state.incidentReviews.find((r) => r.incidentId === id);
  const open = incidents.filter((i) => !reviewOf(i.id)?.signedOff);
  const rows = incidents.filter((i) => (tab === "all" || (tab === "open" ? !reviewOf(i.id)?.signedOff : !!reviewOf(i.id)?.signedOff)) && (!q || i.id.includes(q)));

  return (
    <>
      <PageHeader crumb={CRUMB} title="Incidents & Safety" subtitle="Accidents, collapses, flooding and hazards at your sites. Investigate the root cause and the injured workers' follow-up, then sign off; the signed report goes to the company and to RMB." />

      <KpiRow>
        <KpiTile icon={IconAlertOctagon} label="Awaiting your sign-off" value={open.length} hint={`${open.filter((i) => i.severity === "High").length} high severity`} alert={open.some((i) => i.severity === "High")} />
        <KpiTile icon={IconFirstAidKit} label="Injured workers" value={incidents.reduce((n, i) => n + i.injured, 0)} hint="all reported incidents" />
        <KpiTile icon={IconSignature} label="Signed off" value={incidents.length - open.length} hint="sent to company & RMB" />
        <KpiTile icon={IconAlertOctagon} label="Reported" value={incidents.length} hint={`across ${new Set(incidents.map((i) => i.siteId)).size} sites`} />
      </KpiRow>

      <Card className="pt-5">
        <div className="border-b border-gray-200 px-5"><Tabs items={[{ key: "open", label: `Open (${open.length})` }, { key: "closed", label: "Signed off" }, { key: "all", label: "All" }]} value={tab} onChange={setTab} /></div>
        {rows.length === 0 ? <Empty>No incidents here.</Empty> : (
          <ul className="divide-y divide-gray-100">
            {rows.map((i) => {
              const r = reviewOf(i.id);
              return (
                <li key={i.id} className="px-5 py-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium">{i.id} · {i.kind} <StatusBadge tone={sevTone[i.severity]}>{i.severity}</StatusBadge> {r?.signedOff ? <StatusBadge tone="success">Signed off</StatusBadge> : <StatusBadge tone="pending">{i.status}</StatusBadge>}</p>
                      <p className="text-sm text-ink/60">{siteNameOf(state.sites, i.siteId)}{i.shaftId ? ` · ${i.shaftId}` : ""} · {i.date} · reported by {i.reportedBy} · {i.injured} injured</p>
                    </div>
                    {!r?.signedOff && (
                      <button onClick={() => setReview(i)} className="shrink-0 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">Investigate & sign off</button>
                    )}
                  </div>
                  <ol className="mt-4 space-y-2 border-l-2 border-gray-100 pl-4 text-sm">
                    <li><b className="font-medium">Reported:</b> {i.description}</li>
                    {i.actions && <li><b className="font-medium">Company action:</b> {i.actions}</li>}
                    {r?.rootCause && <li><b className="font-medium">Root cause:</b> {r.rootCause}</li>}
                    {r?.medical && <li><b className="font-medium">Medical / insurance follow-up:</b> {r.medical}</li>}
                    {r?.signedOff && <li className="text-[#1F6B3A]"><b className="font-medium">Signed off</b> by {r.signedOff.by} · {fmtStamp(r.signedOff.at)} · sent to RMB</li>}
                  </ol>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {review && (
        <Modal
          title={`Investigation · ${review.id}`}
          subtitle={`${review.kind} at ${siteNameOf(state.sites, review.siteId)}. Signing off closes the incident and sends your report to the company and to RMB.`}
          onClose={() => setReview(null)}
          footer={
            <>
              <CancelButton onClick={() => setReview(null)} />
              <button type="submit" form="inc" value="save" className="rounded-full border border-gray-200 px-5 py-3 text-[15px] font-medium hover:bg-page">Save draft</button>
              <button type="submit" form="inc" value="sign" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Sign off & send</button>
            </>
          }
        >
          <form
            id="inc"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const sign = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "sign";
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              const res = saveIncidentInvestigation(review.id, v.root, v.medical, sign);
              if (!res.ok) return toast(res.error ?? "Could not save", "error");
              toast(sign ? `${review.id} signed off and sent to RMB` : "Investigation saved");
              setReview(null);
            }}
          >
            <p className="rounded-2xl bg-page px-4 py-3 text-sm">{review.description}</p>
            <Field label="Root cause"><textarea name="root" rows={3} defaultValue={reviewOf(review.id)?.rootCause} className={`${inputClass} h-auto py-3`} /></Field>
            <Field label="Injured workers: medical & insurance follow-up" hint={review.injured ? `${review.injured} injured; required to sign off.` : "No injuries reported."}><textarea name="medical" rows={2} defaultValue={reviewOf(review.id)?.medical} className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
