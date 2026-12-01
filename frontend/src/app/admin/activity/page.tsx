"use client";

import { useCallback, useState } from "react";
import { IconActivity, IconDownload, IconSearch } from "@tabler/icons-react";
import { Card, Empty, PageHeader, Pagination, StatCard, StatusBadge, usePaged } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, DAY_MS, fmtWhen, shortHash, useAdmin } from "@/components/admin/common";
import { activityByDay } from "@/lib/admin";
import { downloadCSV } from "@/lib/csv";
import { useQueryParam } from "@/lib/useQueryParam";

/** Badge colour per performing role; supply-chain roles share the blue. */
const ROLE_TONE: Record<string, "info" | "pending" | "success" | "blue"> = { Admin: "info", Regulator: "pending", Inspector: "success" };

/** Protocol activity: every anchored action across the network, filterable and exportable. */
export default function ActivityPage() {
  const { activity } = useAdmin();
  const [role, setRole] = useState("all");
  const [q, setQ] = useState("");
  useQueryParam("q", useCallback((v: string) => (setQ(v), setRole("all")), []));
  useQueryParam("role", useCallback((v: string) => setRole(v), []));
  // Roles that have performed something, busiest first.
  const roleCounts = Object.entries(activity.reduce<Record<string, number>>((m, a) => ((m[a.role] = (m[a.role] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);

  const t = q.trim().toLowerCase();
  const rows = activity.filter((a) => (role === "all" || a.role === role) && (!t || [a.action, a.ref, a.by, a.note, a.txHash].some((x) => x.toLowerCase().includes(t))));
  const { rows: page, pager } = usePaged(rows, 12);
  const last = (d: number) => activity.filter((a) => a.at > Date.now() - d * DAY_MS);
  const spark = activityByDay(activity, 7).map((d) => d.count);

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Network Activity"
        subtitle="Every action anchored on MineNet: admin changes, regulator decisions, inspector sign-offs and lot events, each with its transaction."
        actions={
          <button onClick={() => downloadCSV("minenet-network-activity", rows, [["Time", (a) => new Date(a.at).toISOString()], ["Source", (a) => a.source], ["Performed by", (a) => a.role], ["Action", (a) => a.action], ["Reference", (a) => a.ref], ["By", (a) => a.by], ["Note", (a) => a.note], ["Tx", (a) => a.txHash]])} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium hover:border-gray-300">
            <IconDownload className="size-4" /> Export CSV
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconActivity} tone="green" label="Last 24 hours" value={last(1).length} delta="actions" deltaDir="none" note="" spark={spark} />
        <StatCard icon={IconActivity} tone="orange" label="Regulator decisions (30 d)" value={last(30).filter((a) => a.source === "Regulators").length} delta="quarantines, directives, fines" deltaDir="none" note="" spark={spark} />
        <StatCard icon={IconActivity} tone="violet" label="Inspector sign-offs (30 d)" value={last(30).filter((a) => a.source === "Inspectors").length} delta="reports, lots, workers" deltaDir="none" note="" spark={spark} />
        <StatCard icon={IconActivity} tone="gray" label="Admin changes (30 d)" value={last(30).filter((a) => a.source === "Admin").length} delta="regulators & roles" deltaDir="none" note="" spark={spark} />
      </div>

      <Card className="pt-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-200 px-5">
          <div className="flex w-full min-w-0 items-end gap-3">
            <span className="mb-3 shrink-0 text-xs font-medium tracking-wide text-ink/45 uppercase">Performed by</span>
            <div className="min-w-0 overflow-x-auto [scrollbar-width:none]">
              <Tabs items={[{ key: "all", label: "All roles", count: activity.length }, ...roleCounts.map(([r, n]) => ({ key: r, label: r, count: n }))]} value={role} onChange={setRole} />
            </div>
          </div>
          <label className="mb-3 ml-auto flex h-10 w-full max-w-[340px] items-center gap-2 rounded-full border border-gray-200 px-4">
            <IconSearch className="size-4 text-ink/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Action, reference, person or tx…" aria-label="Search activity" className="w-full bg-transparent text-sm outline-none" />
          </label>
        </div>
        {page.length === 0 ? (
          <Empty>No activity matches.</Empty>
        ) : (
          <ul className="divide-y divide-gray-100">
            {page.map((a) => (
              <li key={`${a.source}-${a.id}`} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start">
                <span className="w-32 shrink-0">
                  <StatusBadge tone={ROLE_TONE[a.role] ?? "blue"} dot={false}>{a.role}</StatusBadge>
                  <span className="mt-1 block text-[11px] text-ink/40">{a.source}</span>
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold">{a.action}</span> <span className="text-ink/55">· {a.ref}</span>
                  {a.note && <span className="block text-ink/65">{a.note}</span>}
                  <span className="block text-xs text-ink/45">by {a.by}</span>
                </span>
                <span className="shrink-0 text-right text-xs text-ink/50">
                  {fmtWhen(a.at)}
                  <span className="block font-mono text-[11px]" title={a.txHash}>tx {shortHash(a.txHash)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Pagination {...pager} noun="actions" />
      </Card>
    </>
  );
}
