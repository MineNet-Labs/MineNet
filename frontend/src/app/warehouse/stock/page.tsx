"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconBox, IconClock, IconLock, IconSearch } from "@tabler/icons-react";
import { Card, Empty, FilterSelect, PageHeader, Pagination, RowMenu, StatCard, usePaged } from "@/components/ui";
import { CRUMB, StatusBadge, TH, lotTone, permHint, useCan } from "@/components/warehouse/common";
import { MoveModal, RaiseCaseModal } from "@/components/warehouse/forms";
import { useStore } from "@/lib/store";
import { LONG_STAY_DAYS, daysSince, depositorName, inStore, kgFmt, lotValueUsd, usd, type WhLot } from "@/lib/warehouse";

export default function StockPage() {
  const router = useRouter();
  const s = useStore((x) => x);
  const canMove = useCan("move");
  const [status, setStatus] = useState("");
  const [mineral, setMineral] = useState("");
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<null | { move: WhLot } | { hold: WhLot }>(null);
  const all = s.whLots.filter((l) => (status ? l.status === status : l.status !== "Released"));
  const rows = all.filter((l) => (!mineral || l.mineral === mineral) && (!q || `${l.id} ${depositorName(s, l.depositorId)} ${l.bay}`.toLowerCase().includes(q.toLowerCase())));
  const { rows: page, pager } = usePaged(rows, 8);
  const live = inStore(s);
  const held = live.filter((l) => l.status === "On hold" || l.status === "Quarantined");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Stock" subtitle="Every lot held, who owns it, where it is and how long it has been here." />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconBox} tone="green" label="Lots in store" value={live.length} deltaDir="none" delta="" note={kgFmt(live.reduce((n, l) => n + l.kg, 0))} spark={[5, 6, 6, 7, 6, 7, 8]} />
        <StatCard icon={IconLock} tone="orange" label="Stock value" value={usd(live.reduce((n, l) => n + lotValueUsd(l), 0))} deltaDir="none" delta="" note="at reference prices" spark={[4, 5, 5, 6, 6, 7, 7]} />
        <StatCard icon={IconAlertTriangle} tone="gray" label="On hold" value={held.length} deltaDir="none" delta="" note="can't be released" spark={[1, 2, 1, 2, 1, 1, 1]} />
        <StatCard icon={IconClock} tone="orange" label={`Over ${LONG_STAY_DAYS} days`} value={live.filter((l) => daysSince(l.received) > LONG_STAY_DAYS).length} deltaDir="none" delta="" note="long stays" spark={[0, 1, 1, 1, 1, 1, 1]} />
      </div>
      <Card className="pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5">
          <label className="flex h-11 items-center gap-2 rounded-full bg-page px-4">
            <IconSearch className="size-4 text-ink/50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lot, owner or bay" className="w-52 bg-transparent text-sm outline-none" />
          </label>
          <div className="flex flex-wrap gap-3">
            <FilterSelect label="All minerals" options={[...new Set(s.whLots.map((l) => l.mineral))]} value={mineral} onChange={setMineral} />
            <FilterSelect label="In store" options={["Available", "Reserved", "On hold", "Quarantined", "Released"]} value={status} onChange={setStatus} />
          </div>
        </div>
        <div className="mt-4 px-2">
          {page.length === 0 ? <Empty>No lots match.</Empty> : (
            <table className="w-full text-left text-sm">
              <TH cols={["Lot", "Owner", "Quantity", "Bay", "Days in store", "Status", ""]} />
              <tbody>
                {page.map((l) => {
                  const days = daysSince(l.received);
                  return (
                    <tr key={l.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3"><Link href={`/warehouse/stock/${l.id}`} className="font-medium hover:text-[#1F5B3A]">{l.id}</Link><span className="block text-xs text-ink/60">{l.mineral} · {l.grade}</span></td>
                      <td className="px-3">{depositorName(s, l.depositorId)}</td>
                      <td className="px-3">{kgFmt(l.kg)}</td>
                      <td className="px-3">{l.status === "Released" ? "—" : l.bay}</td>
                      <td className={`px-3 ${days > LONG_STAY_DAYS && l.status !== "Released" ? "font-medium text-accent" : ""}`}>{l.status === "Released" ? `left ${l.released}` : `${days} d`}</td>
                      <td className="px-3"><StatusBadge tone={lotTone[l.status]}>{l.status}</StatusBadge></td>
                      <td className="px-3 text-right">
                        {l.status !== "Released" && (
                          <RowMenu items={[
                            { label: "Open lot", onClick: () => router.push(`/warehouse/stock/${l.id}`) },
                            ...(canMove ? [{ label: "Move to another bay", onClick: () => setModal({ move: l }) }] : []),
                            ...(l.status === "Available" || l.status === "Reserved" ? [{ label: "Put on hold (open case)", danger: true, onClick: () => setModal({ hold: l }) }] : []),
                          ]} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="lots" />
        {!canMove && <p className="px-5 pb-4 text-xs text-ink/55">Moving lots: {permHint("move")}.</p>}
      </Card>
      {modal && "move" in modal && <MoveModal lot={modal.move} onClose={() => setModal(null)} />}
      {modal && "hold" in modal && <RaiseCaseModal lot={modal.hold} onClose={() => setModal(null)} />}
    </>
  );
}
