"use client";

import Link from "next/link";
import { useState } from "react";
import { IconLayoutGrid } from "@tabler/icons-react";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { CRUMB, CapBar, StatusBadge, lotTone, permHint, useCan } from "@/components/warehouse/common";
import { MoveModal } from "@/components/warehouse/forms";
import { useStore } from "@/lib/store";
import { bayRoom, depositorName, kgFmt, usedKg, type WhLot } from "@/lib/warehouse";

export default function BaysPage() {
  const s = useStore((x) => x);
  const canMove = useCan("move");
  const [move, setMove] = useState<WhLot | null>(null);
  const zones = [...new Set(s.whBays.map((b) => b.zone))];
  return (
    <>
      <PageHeader crumb={CRUMB} title="Storage Bays" subtitle="Capacity, what each bay may hold and what is in it. Warnings at 80% and 95% full." />
      {zones.map((z) => (
        <Card key={z} className="p-5">
          <CardTitle icon={IconLayoutGrid}>{z}</CardTitle>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {s.whBays.filter((b) => b.zone === z).map((b) => {
              const used = usedKg(s, b.id);
              const pct = Math.round((used / b.capacityKg) * 100);
              const lots = s.whLots.filter((l) => l.bay === b.id && l.status !== "Released");
              return (
                <div key={b.id} className="rounded-2xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <b className="text-lg">{b.id}</b>
                    <span className={`text-sm ${pct >= 95 ? "font-medium text-danger" : pct >= 80 ? "font-medium text-accent" : "text-ink/70"}`}>{kgFmt(used)} / {kgFmt(b.capacityKg)} · {pct}%</span>
                  </div>
                  <div className="mt-2"><CapBar pct={pct} /></div>
                  <p className="mt-2 text-xs text-ink/55">Holds: {b.minerals.join(", ")} · {kgFmt(Math.max(0, bayRoom(s, b.id)))} free</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {lots.map((l) => (
                      <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-page px-3 py-2">
                        <Link href={`/warehouse/stock/${l.id}`} className="hover:text-[#1F5B3A]"><b className="font-medium">{l.id}</b> · {l.mineral} · {kgFmt(l.kg)}<span className="block text-xs text-ink/60">{depositorName(s, l.depositorId)}</span></Link>
                        <span className="flex items-center gap-2"><StatusBadge tone={lotTone[l.status]}>{l.status}</StatusBadge><button disabled={!canMove} title={!canMove ? permHint("move") : undefined} onClick={() => setMove(l)} className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs hover:border-[#1F5B3A] disabled:opacity-50">Move</button></span>
                      </li>
                    ))}
                    {lots.length === 0 && <li className="text-ink/55">Empty.</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        </Card>
      ))}
      {move && <MoveModal lot={move} onClose={() => setMove(null)} />}
    </>
  );
}
