"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { IconArrowRight, IconSearch } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { CRUMB, ROLE_ICON, fmtWhen, partyTone, shortHash, useAdmin } from "@/components/admin/common";
import { ROLE_INFO, ROLE_PAGES, orgName, type Participant, type ProtocolRole } from "@/lib/admin";
import { useQueryParam } from "@/lib/useQueryParam";

function ParticipantTable({ list }: { list: Participant[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-head text-left text-ink/60">
          <tr>{["Participant", "Licensed by", "Licence", "Wallet", "Since", "Status"].map((h) => <th key={h} className="px-5 py-2.5 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {list.map((p) => (
            <tr key={p.id}>
              <td className="px-5 py-3"><p className="font-medium">{p.name}</p><p className="text-xs text-ink/50">{p.id}</p></td>
              <td className="px-5 py-3 font-semibold">{p.licensedBy}</td>
              <td className="px-5 py-3 text-xs">{p.licence}</td>
              <td className="px-5 py-3 font-mono text-xs">{shortHash(p.wallet)}</td>
              <td className="px-5 py-3 text-ink/65">{p.since}</td>
              <td className="px-5 py-3"><StatusBadge tone={partyTone[p.status]}>{p.status}</StatusBadge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * One participant role's page (sidebar → Participants → a role). Read-only:
 * regulators license, suspend and reinstate participants.
 */
export function ParticipantsView({ only }: { only: ProtocolRole }) {
  const { participants, roles, activity } = useAdmin();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  useQueryParam("q", useCallback((v: string) => setQ(v), []));

  const t = q.trim().toLowerCase();
  const rows = participants.filter((p) => p.role === only && (!status || p.status === status) && (!t || [p.id, p.name, p.licence, p.wallet].some((x) => x.toLowerCase().includes(t))));
  const filtering = !!(t || status);

  const filters = (
    <div className="flex flex-wrap items-center gap-2.5">
      <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-full border border-gray-200 bg-white px-4">
        <IconSearch className="size-4 text-ink/40" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Company, licence, wallet…" aria-label="Search participants" className="w-full bg-transparent text-sm outline-none" />
      </label>
      <div className="w-40">
        <Select size="sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          <option>Active</option>
          <option>Suspended</option>
        </Select>
      </div>
    </div>
  );

    const info = ROLE_INFO[only];
    const page = ROLE_PAGES.find((r) => r.role === only)!;
    const cfg = roles.find((c) => c.role === only);
    const all = participants.filter((p) => p.role === only);
    const Icon = ROLE_ICON[only];
    const recent = activity.filter((a) => a.role === info.label).slice(0, 5);
    const stats: [string, React.ReactNode][] = [
      ["Licensed", all.length],
      ["Active", all.filter((p) => p.status === "Active").length],
      ["Suspended", all.filter((p) => p.status === "Suspended").length],
      ["Licensed by", cfg?.authority ?? "Admin"],
    ];
    return (
      <>
        <PageHeader crumb={CRUMB} title={page.plural} subtitle={`${info.is}. Read-only: ${cfg?.authority ? `${cfg.authority} (${orgName(cfg.authority)}) licenses, suspends and reinstates them` : "only the admin can onboard them"}.`} />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="flex items-center gap-3.5 rounded-2xl border-[1.5px] border-[#1F5B3A]/25 bg-white p-4">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${label === "Suspended" && value ? "bg-danger-soft text-danger" : "bg-primary-soft text-[#1F5B3A]"}`}><Icon className="size-5" /></span>
              <span>
                <span className={`block font-heading text-[24px] leading-none font-bold ${label === "Suspended" && value ? "text-danger" : ""}`}>{value}</span>
                <span className="mt-1 block text-sm text-ink/55">{label}</span>
              </span>
            </div>
          ))}
        </div>

        <p className="flex flex-wrap items-center gap-2 text-xs text-ink/55">
          Permitted actions:
          {info.actions.map((a) => <span key={a} className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-ink/70 ring-1 ring-gray-100">{a}</span>)}
          {!cfg?.enabled && <StatusBadge tone="neutral">Role retired</StatusBadge>}
          <Link href="/admin/roles" className="ml-auto font-medium text-[#1F5B3A] hover:underline">Manage role</Link>
        </p>

        {filters}

        <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
          <Card className="overflow-hidden">
            {rows.length === 0 ? <Empty>{filtering ? "No participants match these filters." : `No ${page.plural.toLowerCase()} yet.`}</Empty> : <ParticipantTable list={rows} />}
          </Card>
          <Card className="p-5">
            <p className="flex items-center justify-between font-semibold">
              Recent activity
              <Link href={`/admin/activity?role=${encodeURIComponent(info.label)}`} className="flex items-center gap-1 text-sm font-medium text-[#1F5B3A] hover:underline">View all <IconArrowRight className="size-4" /></Link>
            </p>
            {recent.length === 0 ? (
              <p className="mt-4 text-sm text-ink/50">No recorded actions by {page.plural.toLowerCase()} yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {recent.map((a) => (
                  <li key={`${a.source}-${a.id}`} className="py-2.5 text-sm">
                    <p><span className="font-medium">{a.action}</span> <span className="text-ink/50">· {a.ref}</span></p>
                    <p className="text-xs text-ink/50">{a.by} · {fmtWhen(a.at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </>
    );
}
