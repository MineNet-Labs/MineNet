"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconActivity, IconBuildingBank, IconDownload, IconKey, IconPlus, IconUsersGroup } from "@tabler/icons-react";
import { Card, CardTitle, PageHeader, PrimaryButton, StatCard, StatusBadge, ViewAll, firstName } from "@/components/ui";
import { noticeIcon } from "@/components/noticeIcon";
import { CRUMB, DAY_MS, fmtWhen, termDays, useAdmin } from "@/components/admin/common";
import { REGULATOR_ORGS, ROLE_INFO, activityByDay } from "@/lib/admin";
import { downloadCSV } from "@/lib/csv";
import { update } from "@/lib/store";

const SOURCE_TONE = { Admin: "info", Regulators: "pending", Inspectors: "success", "Supply chain": "blue" } as const;

/** Protocol admin overview: regulators, licensing, participants and the network's activity. */
function AdminOverview() {
  const router = useRouter();
  const { me, regulators, active, participants, roles, notices, activity } = useAdmin();
  const [now] = useState(() => Date.now());
  const days = activityByDay(activity, 14);
  const max = Math.max(1, ...days.map((d) => d.count));
  const week = activity.filter((a) => a.at > now - 7 * DAY_MS).length;
  const ending = active.filter((r) => termDays(r.termEnds) <= 30);
  const unassigned = roles.filter((c) => c.enabled && !c.authority && c.role !== "REGULATOR");
  const unread = notices.filter((n) => !n.read);

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title={`Hey there, ${firstName(me.name)}!`}
        subtitle="Welcome back, here is today's MineNet network: regulators, licensing and protocol activity."
        actions={
          <>
            <button
              onClick={() => downloadCSV("minenet-network-activity", activity, [["Time", (a) => new Date(a.at).toISOString()], ["Source", (a) => a.source], ["Performed by", (a) => a.role], ["Action", (a) => a.action], ["Reference", (a) => a.ref], ["By", (a) => a.by], ["Note", (a) => a.note], ["Tx", (a) => a.txHash]])}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium hover:border-gray-300"
            >
              <IconDownload className="size-4" /> Download report
            </button>
            <PrimaryButton icon={IconPlus} onClick={() => router.push("/admin/regulators?new=1")}>Onboard regulator</PrimaryButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconBuildingBank} tone="green" label="Active regulators" value={active.length} delta={`${new Set(active.map((r) => r.orgId)).size} institutions`} deltaDir="none" note="" spark={[4, 5, 5, 6, 6, 7, active.length]} />
        <StatCard icon={IconUsersGroup} tone="green" label="Licensed participants" value={participants.length} delta={`${participants.filter((p) => p.status === "Suspended").length} suspended`} deltaDir="none" deltaClass="text-danger" note="" spark={[12, 14, 15, 17, 18, 20, participants.length]} />
        <StatCard icon={IconKey} tone="orange" label="Roles enabled" value={`${roles.filter((c) => c.enabled).length}/${roles.length}`} delta={`${unassigned.length} admin-licensed`} deltaDir="none" note="" spark={[14, 14, 14, 14, 14, 14, roles.filter((c) => c.enabled).length]} />
        <StatCard icon={IconActivity} tone="violet" label="Protocol actions (7 days)" value={week} delta={`${activity.length} recorded`} deltaDir="none" note="" spark={days.slice(-7).map((d) => d.count)} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Card className="p-5">
          <CardTitle icon={IconActivity} action={<ViewAll href="/admin/activity" />}>Network activity</CardTitle>
          <p className="mt-1 text-sm text-ink/55">On-chain actions per day across admin, regulators, inspectors and the supply chain (last 14 days).</p>
          <div className="mt-5 flex h-36 items-end gap-1.5">
            {days.map((d, i) => (
              <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5" title={`${d.label}: ${d.count} actions`}>
                <div className="w-full rounded-md" style={{ height: `${Math.max(4, (d.count / max) * 120)}px`, background: i === days.length - 1 ? "#d0751a" : "#1F5B3A", opacity: d.count ? 1 : 0.15 }} />
                <span className="hidden text-[10px] text-ink/45 sm:block">{i % 2 === days.length % 2 ? d.label : ""}</span>
              </div>
            ))}
          </div>
          <ul className="mt-5 divide-y divide-gray-100 border-t border-gray-100">
            {activity.slice(0, 6).map((a) => (
              <li key={`${a.source}-${a.id}`} className="flex items-start gap-3 py-3 text-sm">
                <StatusBadge tone={SOURCE_TONE[a.source]} dot={false}>{a.source}</StatusBadge>
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{a.action}</span> · <span className="text-ink/60">{a.ref}</span>
                  <span className="block truncate text-ink/55">{a.note}</span>
                </span>
                <span className="shrink-0 text-xs text-ink/45">{fmtWhen(a.at)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle action={<ViewAll href="/admin/notifications" />}>Notifications {unread.length > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#1F5B3A] px-1.5 text-xs text-white">{unread.length}</span>}</CardTitle>
            <ul className="mt-3 space-y-1">
              {notices.slice(0, 4).map((n) => {
                const Icon = noticeIcon[n.kind];
                return (
                  <li key={n.id}>
                    <Link href={n.href} onClick={() => update((s) => ({ adminNotices: s.adminNotices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }))} className="flex gap-3 rounded-xl px-2 py-2.5 hover:bg-page">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft"><Icon className="size-4 text-[#1F5B3A]" /></span>
                      <span className={`flex-1 text-sm ${n.read ? "text-ink/60" : "font-medium"}`}>{n.text}</span>
                      {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card className="p-5">
            <CardTitle icon={IconBuildingBank} action={<ViewAll href="/admin/roles" label="Manage" />}>Licensing authorities</CardTitle>
            <ul className="mt-3 space-y-3">
              {REGULATOR_ORGS.map((o) => {
                const licensed = roles.filter((c) => c.enabled && c.authority === o.id);
                return (
                  <li key={o.id} className="rounded-xl border border-gray-100 p-3">
                    <p className="flex items-center justify-between text-sm font-semibold">{o.id} <span className="text-xs font-normal text-ink/50">{active.filter((r) => r.orgId === o.id).length} regulators</span></p>
                    <p className="mt-1 flex flex-wrap gap-1.5">
                      {licensed.length ? licensed.map((c) => <span key={c.role} className="rounded-full bg-page px-2 py-0.5 text-xs text-ink/70">{ROLE_INFO[c.role].label}</span>) : <span className="text-xs text-ink/45">No roles assigned</span>}
                    </p>
                  </li>
                );
              })}
            </ul>
            {(ending.length > 0 || unassigned.length > 0) && (
              <div className="mt-4 space-y-1.5 rounded-xl bg-accent-soft/70 p-3 text-xs text-ink/75">
                {ending.length > 0 && <p><b className="font-semibold">{ending.length}</b> regulator term{ending.length > 1 ? "s" : ""} end within 30 days.</p>}
                {unassigned.length > 0 && <p>{unassigned.map((c) => ROLE_INFO[c.role].label).join(", ")}: licensed by the admin only.</p>}
              </div>
            )}
          </Card>
        </div>
      </div>
      <p className="text-xs text-ink/45">{regulators.length - active.length} revoked regulator account(s) kept for the record.</p>
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="admin">
      <AdminOverview />
    </FirstTimeGate>
  );
}
