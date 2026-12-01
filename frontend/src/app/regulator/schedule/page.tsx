"use client";

import Link from "next/link";
import { useState } from "react";
import { IconCalendarPlus, IconCloudDownload, IconDice5, IconClockExclamation } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, PrimaryButton, StatusBadge, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { CRUMB, fieldTone, siteNameOf, useRegulator } from "@/components/regulator/common";
import { downloadFile } from "@/lib/csv";
import { CHECKLIST, fmtDate, fmtWhen, markOffline, nowMs, scheduleInspection, type FieldInspection, type InspectionType } from "@/lib/regulator";

const TYPES: InspectionType[] = ["Routine quarterly", "Spot check", "Re-inspection", "Incident follow-up"];

export default function SchedulePage() {
  const { state, me, sites, inspections, directives, reactivations } = useRegulator();
  const [adding, setAdding] = useState(false);
  const now = nowMs();
  const upcoming = inspections.filter((i) => i.status !== "Completed").sort((a, b) => a.due - b.due);
  const followUps = [
    ...directives.filter((d) => d.status === "Open" || d.status === "Fix rejected").map((d) => ({ id: d.id, siteId: d.siteId, what: `${d.kind}: ${d.required}`, due: d.dueAt, href: "/regulator/remediation" })),
    ...reactivations.filter((r) => r.status === "Pending" && !r.safety).map((r) => ({ id: r.id, siteId: r.siteId, what: "Physical re-inspection for reactivation", due: r.at + 14 * 86_400_000, href: "/regulator/concessions" })),
  ].sort((a, b) => a.due - b.due);

  // Offline pack: everything needed on site with no network; results sync back when online.
  const pack = (i: FieldInspection) => {
    const site = state.sites.find((s) => s.id === i.siteId)!;
    const permit = state.permits.find((p) => p.siteId === i.siteId);
    const body = {
      inspection: i.id, type: i.type, site: site.name, district: site.district, licence: site.licence, licenceExpiry: site.licenceExpiry, mdp: permit?.mdp, eia: permit?.eia,
      openDirectives: state.directives.filter((d) => d.siteId === i.siteId && d.status !== "Verified").map((d) => ({ id: d.id, kind: d.kind, required: d.required })),
      workforce: state.siteWorkforce.find((w) => w.siteId === i.siteId),
      checklist: CHECKLIST, inspector: me.name, badge: me.badge, generated: new Date().toISOString(),
    };
    downloadFile(`${i.id}-offline-pack.json`, JSON.stringify(body, null, 2), "application/json");
    markOffline(i.id);
    toast(`Offline pack for ${site.name} downloaded`);
  };

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Inspection Schedule & Field Assignments"
        subtitle="Routine quarterly audits, surprise spot checks and re-inspections for suspended sites. Lot inspections are assigned by random draw (InspectionRegistry, Chainlink VRF), never chosen by the operator."
        actions={<PrimaryButton icon={IconCalendarPlus} onClick={() => setAdding(true)}>Schedule visit</PrimaryButton>}
      />

      <Card className="pt-5">
        <div className="px-5"><CardTitle icon={IconCalendarPlus} iconClass="text-[#1F5B3A]">Upcoming site visits</CardTitle></div>
        <div className="mt-4 overflow-x-auto">
          {upcoming.length === 0 ? <Empty>No visits scheduled.</Empty> : (
            <table className="w-full min-w-[860px] text-left text-[15px]">
              <TH cols={["Visit", "Site", "Type", "When", "Status", "Offline pack", ""]} />
              <tbody>
                {upcoming.map((i) => (
                  <tr key={i.id} className="border-t border-gray-100">
                    <td className="px-3 py-3.5 font-medium">{i.id}<span className="block text-xs font-normal text-ink/60">{i.inspector}</span></td>
                    <td className="px-3 py-3.5">{siteNameOf(state.sites, i.siteId)}</td>
                    <td className="px-3 py-3.5">{i.type}<span className="block text-xs text-ink/60">{i.announced ? "Announced to operator" : "Unannounced"}</span></td>
                    <td className={`px-3 py-3.5 text-sm ${i.due < now ? "font-medium text-danger" : ""}`}>{fmtDate(i.due)}<span className="block text-xs">{i.due < now ? `overdue · ${fmtWhen(i.due)}` : fmtWhen(i.due)}</span></td>
                    <td className="px-3 py-3.5"><StatusBadge tone={i.due < now ? "danger" : fieldTone[i.status]}>{i.due < now ? "Overdue" : i.status}</StatusBadge></td>
                    <td className="px-3 py-3.5"><button onClick={() => pack(i)} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-sm hover:bg-page"><IconCloudDownload className="size-4" /> {i.offline ? "Downloaded" : "Download"}</button></td>
                    <td className="px-3 py-3.5 text-right"><Link href={`/regulator/inspections?id=${i.id}`} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="h-5" />
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconClockExclamation} iconClass="text-danger">Follow-up deadlines</CardTitle>
          <ul className="mt-4 divide-y divide-gray-100">
            {followUps.map((f) => (
              <li key={f.id}>
                <Link href={f.href} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-page">
                  <span className="min-w-0 flex-1 text-sm"><b className="block font-medium">{f.id} · {siteNameOf(state.sites, f.siteId)}</b><span className="line-clamp-1 text-ink/65">{f.what}</span></span>
                  <span className={`shrink-0 text-sm ${f.due < now ? "font-medium text-danger" : "text-ink/60"}`}>{f.due < now ? `overdue ${fmtWhen(f.due).replace(" ago", "")}` : `due ${fmtWhen(f.due)}`}</span>
                </Link>
              </li>
            ))}
            {followUps.length === 0 && <Empty>No follow-ups due.</Empty>}
          </ul>
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconDice5} iconClass="text-violet">Lot inspection assignments</CardTitle>
          <p className="mt-2 text-sm text-ink/70">Owners and custodians request lot inspections; the platform draws an available inspector deployed to the site&apos;s district who is independent of both parties. You have the inspection window to complete it or decline (conflict of interest), after which the lot is redrawn. A failed lot is re-inspected only on a regulator&apos;s order.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {state.inspections.filter((i) => sites.some((s) => s.id === i.siteId) && i.status !== "Completed" && i.status !== "Rejected").map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 px-3 py-2"><span>{i.lotId} · {i.type} · {siteNameOf(state.sites, i.siteId)}</span><StatusBadge tone="blue">{i.inspector ? `Drawn: ${i.inspector}` : "Draw pending"}</StatusBadge></li>
            ))}
          </ul>
        </Card>
      </div>

      {adding && (
        <Modal title="Schedule a site visit" subtitle="Unannounced visits are not shown to the operator." onClose={() => setAdding(false)} footer={<><CancelButton onClick={() => setAdding(false)} /><button type="submit" form="sch" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Schedule</button></>}>
          <form
            id="sch"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              const id = scheduleInspection({ siteId: v.site, type: v.type as InspectionType, dueAt: Date.parse(`${v.date}T08:00`), announced: v.announced === "Announced" });
              toast(`${id} scheduled`);
              setAdding(false);
            }}
          >
            <Field label="Site" className="col-span-2"><Select name="site" required defaultValue={sites[0]?.id}>{sites.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.district}</option>)}</Select></Field>
            <Field label="Type"><Select name="type" defaultValue={TYPES[0]}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
            <Field label="Notice"><Select name="announced" defaultValue="Announced"><option>Announced</option><option>Unannounced</option></Select></Field>
            <Field label="Date" className="col-span-2"><input name="date" type="date" required defaultValue={new Date(now + 7 * 86_400_000).toISOString().slice(0, 10)} className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
