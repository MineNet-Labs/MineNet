"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft, IconMapPin, IconPick, IconShieldCheck, IconUsers } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { ACTION_LABEL, SiteActionModal, actionsFor, type SiteAction } from "@/components/chain/SiteActions";
import { SITES_QUERY, workerLabel, type SiteFull, type useCompanyHr } from "@/lib/chain/hr";
import { fmtGrams, fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

const tone: Record<string, "success" | "pending" | "danger" | "neutral"> = { ACTIVE: "success", DORMANT: "pending", SUSPENDED: "danger", CLOSED: "neutral" };

/** One mine site on-chain: location, licence, validation, minerals, staff seats and actions. */
export function SiteDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Link href="/miner/mining-sites" className="mb-4 inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Mining sites</Link>
      <HrGate what="see this site">{(hr) => <Detail hr={hr} siteId={decodeURIComponent(id)} />}</HrGate>
    </>
  );
}

function Detail({ hr, siteId }: { hr: ReturnType<typeof useCompanyHr>; siteId: string }) {
  const { data, refetch } = useSubgraph<{ sites: SiteFull[] }>(["sites-full", hr.org], SITES_QUERY, { org: hr.org ?? "" }, { enabled: Boolean(hr.org), refetchMs: 20_000 });
  const [action, setAction] = useState<SiteAction | null>(null);
  if (!data) return <p className="text-sm text-ink/60">Reading the site…</p>;
  const s = data.sites.find((x) => x.id === siteId);
  if (!s) return <Empty>Site #{siteId} is not one of your company&apos;s sites on-chain.</Empty>;
  const workers = hr.workers.filter((w) => w.site?.id === s.id && w.active).length;

  return (
    <>
      <PageHeader title={`Site #${s.id}`} subtitle={`${s.village}, ${s.cell}, ${s.sector}, ${s.district}, ${s.province}`} />
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge tone={tone[s.status] ?? "neutral"}>{humanize(s.status)}</StatusBadge>
        <StatusBadge tone={s.validation === "GREEN" ? "success" : s.validation === "RED" ? "danger" : "pending"}>Validation: {humanize(s.validation)}</StatusBadge>
        <span className="flex-1" />
        {actionsFor(s.status).map((a) => <button key={a} onClick={() => setAction(a)} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-medium hover:border-[#1F5B3A]">{ACTION_LABEL[a]}</button>)}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 text-sm">
          <CardTitle icon={IconMapPin}>Location & licence</CardTitle>
          <p className="mt-3">{(s.latitude / 1e6).toFixed(5)}, {(s.longitude / 1e6).toFixed(5)}</p>
          <p className="mt-1 text-ink/60">Concession #{s.concession.id} · licence #{s.concession.licence.id} ({humanize(s.concession.licence.status)}, until {fmtTime(s.concession.licence.validUntil)})</p>
          {s.validUntil && <p className="mt-1 text-ink/60">Validated until {fmtTime(s.validUntil)}</p>}
        </Card>
        <Card className="p-5 text-sm">
          <CardTitle icon={IconUsers}>Staff</CardTitle>
          <ul className="mt-3 space-y-1">
            <li>Manager: {s.manager ? workerLabel(s.manager.id) : <span className="text-ink/50">not appointed</span>}</li>
            <li>HR: {s.hr ? workerLabel(s.hr.id) : <span className="text-ink/50">not appointed</span>}</li>
            <li>Site inspector: {s.inspector ? workerLabel(s.inspector.id) : <span className="text-ink/50">not appointed</span>}</li>
            <li className="pt-1 text-ink/60">{workers} active worker(s)</li>
          </ul>
        </Card>
        <Card className="p-5 text-sm">
          <CardTitle icon={IconShieldCheck}>Safety</CardTitle>
          <p className="mt-3">{s.lastSafetyInspectionAt ? `Last inspection ${fmtTime(s.lastSafetyInspectionAt)}: ${s.lastSafetyInspectionPassed ? "passed" : "failed"}` : "No safety inspection yet."}</p>
        </Card>
      </div>
      <Card className="p-5">
        <CardTitle icon={IconPick}>Minerals</CardTitle>
        {s.minerals.length === 0 ? <Empty>No extraction recorded yet.</Empty> : (
          <table className="mt-3 w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Mineral", "Extracted", "Lotted", "Ceiling", "Reserve"].map((h) => <th key={h} className="px-3 py-2.5 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {s.minerals.map((m) => (
                <tr key={m.mineralName} className="border-b border-gray-100">
                  <td className="px-3 py-2.5">{humanize(m.mineralName)}</td>
                  <td className="px-3">{fmtGrams(m.extracted)}</td>
                  <td className="px-3">{fmtGrams(m.lotted)}</td>
                  <td className="px-3">{m.ceiling ? fmtGrams(m.ceiling) : "—"}</td>
                  <td className="px-3">{m.declaredReserve ? `${fmtGrams(m.declaredReserve)}${m.reserveVerified ? " (verified)" : ""}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {action && <SiteActionModal site={s} action={action} onClose={() => setAction(null)} onDone={() => void refetch()} />}
    </>
  );
}
