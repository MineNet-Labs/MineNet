"use client";

import Link from "next/link";
import { useState } from "react";
import { IconCircleCheck, IconLock, IconTruckLoading } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatCard } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, StatusBadge, TH, releaseTone } from "@/components/warehouse/common";
import { useStore } from "@/lib/store";
import { depositorName, kgFmt, releaseChecks, type ReleaseStatus } from "@/lib/warehouse";

const TABS: ReleaseStatus[] = ["Requested", "Released", "Rejected"];

export default function ReleasesPage() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState<ReleaseStatus>("Requested");
  const rows = s.whReleases.filter((r) => r.status === tab);
  const pending = s.whReleases.filter((r) => r.status === "Requested");
  const ready = pending.filter((r) => releaseChecks(s, r).every((c) => c.ok));
  return (
    <>
      <PageHeader crumb={CRUMB} title="Releases" subtitle="Requests to take lots out. The system checks ownership, escrow, holds, pledges and fees before anything leaves." />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon={IconTruckLoading} tone="orange" label="Requested" value={pending.length} deltaDir="none" delta="" note="waiting" spark={[1, 2, 2, 3, 2, 3, 3]} />
        <StatCard icon={IconCircleCheck} tone="green" label="Ready to hand over" value={ready.length} deltaDir="none" delta="" note="all checks pass" spark={[1, 1, 2, 1, 2, 1, 1]} />
        <StatCard icon={IconLock} tone="gray" label="Blocked" value={pending.length - ready.length} deltaDir="none" delta="" note="see the reason" spark={[1, 2, 1, 2, 2, 2, 2]} />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs items={TABS.map((t) => ({ key: t, label: t }))} value={tab} onChange={(k) => setTab(k as ReleaseStatus)} /></div>
        <div className="px-2 pt-2 pb-3">
          {rows.length === 0 ? <Empty>No {tab.toLowerCase()} releases.</Empty> : (
            <table className="w-full text-left text-sm">
              <TH cols={["Release", "Lot", "Requested by", "Destination", "Checks", "Status"]} />
              <tbody>
                {rows.map((r) => {
                  const lot = s.whLots.find((l) => l.id === r.lotId);
                  const failed = releaseChecks(s, r).filter((c) => !c.ok);
                  return (
                    <tr key={r.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3"><Link href={`/warehouse/releases/${r.id}`} className="font-medium hover:text-[#1F5B3A]">{r.id}</Link><span className="block text-xs text-ink/60">{r.requested}</span></td>
                      <td className="px-3">{r.lotId}<span className="block text-xs text-ink/60">{lot ? `${lot.mineral} · ${kgFmt(lot.kg)}` : ""}</span></td>
                      <td className="px-3">{depositorName(s, r.requestedBy)}</td>
                      <td className="px-3">{r.destination}<span className="block text-xs text-ink/60">{r.transporter}</span></td>
                      <td className="px-3">{r.status !== "Requested" ? "—" : failed.length ? <span className="text-danger">{failed.map((c) => c.label).join(" · ")}</span> : <span className="text-[#1F5B3A]">All pass</span>}</td>
                      <td className="px-3"><StatusBadge tone={releaseTone[r.status]}>{r.status}</StatusBadge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </>
  );
}
