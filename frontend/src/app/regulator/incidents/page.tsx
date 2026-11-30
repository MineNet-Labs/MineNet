"use client";

import { useCallback, useEffect, useState } from "react";
import { IconAlertOctagon, IconFirstAidKit, IconSignature } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, siteNameOf, useRegulator } from "@/components/regulator/common";
import { EnforcementModal } from "@/components/regulator/EnforcementModal";
import { RMB_AUDIENCE, fmtWhen } from "@/lib/regulator";
import { update } from "@/lib/store";
import type { Incident } from "@/lib/data";
import { useQueryParam } from "@/lib/useQueryParam";

const sevTone = { High: "danger", Medium: "pending", Low: "neutral" } as const;

/**
 * Statutory accident and hazard reports, received from the sites. The company's
 * site inspector investigates and signs off; RMB receives the signed report
 * read-only and can still enforce (directive, fine, suspension).
 */
export default function IncidentsPage() {
  const { state, incidents } = useRegulator();
  const [tab, setTab] = useState("open");
  const [q, setQ] = useState("");
  const [enforce, setEnforce] = useState<Incident | null>(null);
  // Opening the page acknowledges the investigations that arrived since the last visit.
  useEffect(() => {
    update((s) => (s.notices.some((n) => n.audience === RMB_AUDIENCE && !n.read && n.href.startsWith("/regulator/incidents")) ? { notices: s.notices.map((n) => (n.audience === RMB_AUDIENCE && n.href.startsWith("/regulator/incidents") ? { ...n, read: true } : n)) } : {}));
  }, []);
  useQueryParam("q", useCallback((v: string) => (setQ(v.toUpperCase()), setTab("all")), []));
  const signed = (id: string) => state.incidentReviews.find((r) => r.incidentId === id)?.signedOff;
  const rows = incidents.filter((i) => (tab === "all" || (tab === "open" ? !signed(i.id) : !!signed(i.id))) && (!q || i.id.includes(q)));
  const open = incidents.filter((i) => !signed(i.id));

  return (
    <>
      <PageHeader crumb={CRUMB} title="Incidents & Safety Alerts" subtitle="Mandatory reports of accidents, collapses, flooding and hazards, with the site inspector's signed investigation: root cause and the injured workers' follow-up. Enforce where the findings call for it." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon={IconAlertOctagon} tone="orange" label="Awaiting inspector" value={open.length} delta={`${open.filter((i) => i.severity === "High").length} high severity`} deltaDir="none" deltaClass="text-danger" note="" spark={[1, 2, 2, 3, 2, 3, open.length]} />
        <StatCard icon={IconFirstAidKit} tone="violet" label="Injured workers" value={incidents.reduce((n, i) => n + i.injured, 0)} delta="all reported incidents" deltaDir="none" note="" spark={[0, 1, 0, 1, 1, 0, 1]} />
        <StatCard icon={IconSignature} tone="green" label="Investigations received" value={incidents.length - open.length} delta="investigation received" deltaDir="none" note="" spark={[1, 1, 2, 2, 3, 3, incidents.length - open.length]} />
      </div>

      <Card className="pt-5">
        <div className="border-b border-gray-200 px-5"><Tabs items={[{ key: "open", label: `Open (${open.length})` }, { key: "closed", label: "Received" }, { key: "all", label: "All" }]} value={tab} onChange={setTab} /></div>
        {rows.length === 0 ? <Empty>No incidents here.</Empty> : (
          <ul className="divide-y divide-gray-100">
            {rows.map((i) => {
              const r = state.incidentReviews.find((x) => x.incidentId === i.id);
              return (
                <li key={i.id} className="px-5 py-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium">{i.id} · {i.kind} <StatusBadge tone={sevTone[i.severity]}>{i.severity}</StatusBadge> {r?.signedOff ? <StatusBadge tone="success">Investigation received</StatusBadge> : <StatusBadge tone="pending">Inspector investigating</StatusBadge>}</p>
                      <p className="text-sm text-ink/60">{siteNameOf(state.sites, i.siteId)}{i.shaftId ? ` · ${i.shaftId}` : ""} · {i.date} · reported by {i.reportedBy} · {i.injured} injured</p>
                    </div>
                    <button onClick={() => setEnforce(i)} className="shrink-0 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">Enforce</button>
                  </div>
                  <ol className="mt-4 space-y-2 border-l-2 border-gray-100 pl-4 text-sm">
                    <li><b className="font-medium">Reported:</b> {i.description}</li>
                    {i.actions && <li><b className="font-medium">Company action:</b> {i.actions}</li>}
                    {r?.rootCause && <li><b className="font-medium">Root cause (inspector):</b> {r.rootCause}</li>}
                    {r?.medical && <li><b className="font-medium">Medical / insurance follow-up:</b> {r.medical}</li>}
                    {r?.signedOff && <li className="text-[#1F6B3A]"><b className="font-medium">Signed off</b> by site inspector {r.signedOff.by} · {fmtWhen(r.signedOff.at)}</li>}
                  </ol>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {enforce && <EnforcementModal siteId={enforce.siteId} siteName={siteNameOf(state.sites, enforce.siteId)} finding={`${enforce.kind} (${enforce.id}): ${enforce.description}`} initial={enforce.severity === "High" ? "Provisional suspension" : "Compliance directive"} onClose={() => setEnforce(null)} />}
    </>
  );
}
