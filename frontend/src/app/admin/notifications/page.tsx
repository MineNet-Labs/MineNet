"use client";

import Link from "next/link";
import { useState } from "react";
import { IconChecks } from "@tabler/icons-react";
import { Card, Empty, PageHeader } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { noticeIcon } from "@/components/noticeIcon";
import { CRUMB, useAdmin } from "@/components/admin/common";
import { update } from "@/lib/store";

const markRead = (id: string) => update((s) => ({ adminNotices: s.adminNotices.map((n) => (n.id === id ? { ...n, read: true } : n)) }));

/** What the admin needs to know: terms ending, suspensions, quarantines, unlicensed roles. */
export default function AdminNotificationsPage() {
  const { notices } = useAdmin();
  const [tab, setTab] = useState("all");
  const unread = notices.filter((n) => !n.read);
  const rows = tab === "unread" ? unread : notices;

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Notifications"
        subtitle="Regulator terms ending, companies suspended, lots quarantined and roles without a licensing institution."
        actions={
          unread.length > 0 && (
            <button onClick={() => update((s) => ({ adminNotices: s.adminNotices.map((n) => ({ ...n, read: true })) }))} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium hover:border-gray-300">
              <IconChecks className="size-4" /> Mark all as read
            </button>
          )
        }
      />
      <Card className="pt-5">
        <div className="border-b border-gray-200 px-5">
          <Tabs items={[{ key: "all", label: "All", count: notices.length }, { key: "unread", label: "Unread", count: unread.length }]} value={tab} onChange={setTab} />
        </div>
        {rows.length === 0 ? (
          <Empty>You&apos;re all caught up.</Empty>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((n) => {
              const Icon = noticeIcon[n.kind];
              return (
                <li key={n.id} className="flex items-start gap-4 px-5 py-4">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${n.kind === "alert" ? "bg-danger-soft" : "bg-primary-soft"}`}>
                    <Icon className={`size-5 ${n.kind === "alert" ? "text-danger" : "text-[#1F5B3A]"}`} />
                  </span>
                  <Link href={n.href} onClick={() => markRead(n.id)} className="min-w-0 flex-1">
                    <p className={`text-[15px] ${n.read ? "text-ink/65" : "font-medium"}`}>{n.text}</p>
                    <p className="mt-0.5 text-xs text-ink/45">{n.date}</p>
                  </Link>
                  {!n.read && (
                    <button onClick={() => markRead(n.id)} className="shrink-0 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-page">Mark read</button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
