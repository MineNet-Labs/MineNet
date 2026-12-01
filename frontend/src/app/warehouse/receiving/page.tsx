"use client";

import Link from "next/link";
import { useState } from "react";
import { IconAlertTriangle, IconRoute, IconTruckDelivery } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatCard } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, StatusBadge, TH, inboundTone, permHint, useCan } from "@/components/warehouse/common";
import { ReceiveModal } from "@/components/warehouse/forms";
import { useStore } from "@/lib/store";
import { daysUntil, depositorName, kgFmt, lateInbound, receivingBlocked, type WhInbound } from "@/lib/warehouse";

const TABS = ["Expected", "Received", "Disputed"] as const;

export default function ReceivingPage() {
  const s = useStore((x) => x);
  const allowed = useCan("receive");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Expected");
  const [open, setOpen] = useState<WhInbound | null>(null);
  const rows = s.whInbound.filter((i) => i.status === tab);
  const blocked = receivingBlocked(s);
  const expected = s.whInbound.filter((i) => i.status === "Expected");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Receiving" subtitle="Lots on their way from transporters. Check the seal, weigh, store and sign." />
      {blocked && (
        <div className="flex items-center gap-3 rounded-[22px] bg-danger-soft px-5 py-4 text-sm text-danger">
          <IconAlertTriangle className="size-5 shrink-0" /> Receiving is blocked: {blocked.name} expired on {blocked.expires}. <Link href="/warehouse/documents" className="font-medium underline">Renew it</Link>
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon={IconTruckDelivery} tone="green" label="On the way" value={expected.length} deltaDir="none" delta="" note={kgFmt(expected.reduce((n, i) => n + i.dispatchedKg, 0))} spark={[2, 3, 2, 4, 3, 3, 3]} />
        <StatCard icon={IconAlertTriangle} tone="orange" label="Late or off route" value={lateInbound(s).length + expected.filter((i) => i.offRoute && daysUntil(i.eta) >= 0).length} deltaDir="none" delta="" note="flagged automatically" spark={[1, 1, 2, 1, 1, 2, 2]} />
        <StatCard icon={IconRoute} tone="gray" label="Disputed arrivals" value={s.whInbound.filter((i) => i.status === "Disputed").length} deltaDir="none" delta="" note="weight or seal" spark={[0, 1, 0, 1, 1, 0, 1]} />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs items={TABS.map((t) => ({ key: t, label: t }))} value={tab} onChange={(k) => setTab(k as typeof tab)} /></div>
        <div className="px-2 pt-2 pb-3">
          {rows.length === 0 ? <Empty>No {tab.toLowerCase()} arrivals.</Empty> : (
            <table className="w-full text-left text-sm">
              <TH cols={["Lot", "From", "Transporter", "Seal", tab === "Expected" ? "Dispatched" : "Net weighed", tab === "Expected" ? "ETA" : "Received", "Status", ""]} />
              <tbody>
                {rows.map((i) => {
                  const late = i.status === "Expected" && daysUntil(i.eta) < 0;
                  return (
                    <tr key={i.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3"><Link href={`/warehouse/receiving/${i.id}`} className="font-medium hover:text-[#1F5B3A]">{i.lotId}</Link><span className="block text-xs text-ink/60">{i.mineral} · {i.grade}</span></td>
                      <td className="px-3">{depositorName(s, i.depositorId)}</td>
                      <td className="px-3">{i.transporter}<span className="block text-xs text-ink/60">{i.vehicle} · {i.driver}</span></td>
                      <td className="px-3 font-mono text-xs">{i.seal}</td>
                      <td className="px-3">{i.receipt ? `${kgFmt(i.receipt.net)} (${i.receipt.diffPct > 0 ? "+" : ""}${i.receipt.diffPct}%)` : kgFmt(i.dispatchedKg)}</td>
                      <td className={`px-3 ${late ? "font-medium text-danger" : ""}`}>{i.receipt?.date ?? i.eta}{late && <span className="block text-xs">late</span>}{i.offRoute && i.status === "Expected" && <span className="block text-xs text-danger">off route</span>}</td>
                      <td className="px-3"><StatusBadge tone={inboundTone[i.status]}>{i.status}</StatusBadge></td>
                      <td className="px-3 text-right">
                        {i.status === "Expected" ? (
                          <PrimaryButton className="!px-4 !py-2 !text-sm" disabled={!allowed || !!blocked} title={!allowed ? permHint("receive") : undefined} onClick={() => setOpen(i)}>Receive</PrimaryButton>
                        ) : <Link href={`/warehouse/receiving/${i.id}`} className="text-sm font-medium text-[#1F5B3A]">View</Link>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {open && <ReceiveModal inb={open} onClose={() => setOpen(null)} />}
    </>
  );
}
