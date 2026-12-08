"use client";

import Link from "next/link";
import { useState } from "react";
import { IconMapPin, IconPlus, IconShieldCheck, IconZzz } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatCard, StatusBadge, type BadgeTone } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { ACTION_LABEL, SiteActionModal, actionsFor, type SiteAction } from "@/components/chain/SiteActions";
import { SITES_QUERY, type SiteFull, type useCompanyHr } from "@/lib/chain/hr";
import { fmtGrams, fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

const siteTone: Record<string, BadgeTone> = { ACTIVE: "success", DORMANT: "pending", SUSPENDED: "danger", CLOSED: "neutral" };

/** The company's mine sites on-chain (MineSiteRegistry): status, validation, extraction; dormancy, reserves and safety measures. */
export default function MiningSitesPage() {
  return (
    <>
      <PageHeader title="Mining sites" subtitle="Your sites on-chain under your concessions. RMB validates each site; you declare dormancy, reserves and safety measures here." />
      <HrGate what="manage your sites">{(hr) => <Sites hr={hr} />}</HrGate>
    </>
  );
}

function Sites({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { data, refetch } = useSubgraph<{ sites: SiteFull[] }>(["sites-full", hr.org], SITES_QUERY, { org: hr.org ?? "" }, { enabled: Boolean(hr.org), refetchMs: 20_000 });
  const sites = data?.sites ?? [];
  const [act, setAct] = useState<{ site: SiteFull; action: SiteAction } | null>(null);

  return (
    <>
      <div className="flex justify-end">
        <Link href="/miner/onchain" className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary"><IconPlus className="size-4" /> Register a site</Link>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconMapPin} tone="green" label="Active" value={sites.filter((s) => s.status === "ACTIVE").length} delta="" note="sites" />
        <StatCard deltaDir="none" icon={IconZzz} tone="orange" label="Dormant or suspended" value={sites.filter((s) => s.status === "DORMANT" || s.status === "SUSPENDED").length} delta="" note="sites" />
        <StatCard deltaDir="none" icon={IconShieldCheck} tone="violet" label="Validated (green)" value={sites.filter((s) => s.validation === "GREEN").length} delta="" note="by RMB" />
      </div>
      <Card className="overflow-x-auto px-2 py-4">
        {!data ? <p className="px-3 text-sm text-ink/60">Reading your sites…</p> : sites.length === 0 ? <Empty>No sites on-chain yet. Register one under your concession.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Site", "Location", "Status", "Validation", "Extracted / lotted", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {sites.map((s) => (
                <tr key={s.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-medium"><Link href={`/miner/mining-sites/${s.id}`} className="hover:underline">Site #{s.id}</Link><span className="block text-xs font-normal text-ink/60">since {fmtTime(s.registeredAt)}</span></td>
                  <td className="px-3">{s.sector}, {s.district}<span className="block text-xs text-ink/60">{s.province}</span></td>
                  <td className="px-3"><StatusBadge tone={siteTone[s.status] ?? "neutral"}>{humanize(s.status)}</StatusBadge></td>
                  <td className="px-3">{humanize(s.validation)}{s.validUntil ? <span className="block text-xs text-ink/60">until {fmtTime(s.validUntil)}</span> : null}</td>
                  <td className="px-3">{s.minerals.length ? s.minerals.map((m) => <span key={m.mineralName} className="block">{humanize(m.mineralName)}: {fmtGrams(m.extracted)} / {fmtGrams(m.lotted)}</span>) : "—"}</td>
                  <td className="px-3 text-right">
                    <span className="flex flex-wrap justify-end gap-2">
                      {actionsFor(s.status).map((a) => <button key={a} onClick={() => setAct({ site: s, action: a })} className="text-xs font-medium text-[#1F5B3A] underline">{ACTION_LABEL[a]}</button>)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {act && <SiteActionModal site={act.site} action={act.action} onClose={() => setAct(null)} onDone={() => void refetch()} />}
    </>
  );
}
