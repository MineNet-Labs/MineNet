"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import Link from "next/link";
import { IconAlertTriangle, IconBox, IconCertificate, IconClock, IconLayoutGrid, IconTruckDelivery, IconTruckLoading } from "@tabler/icons-react";
import { Card, CardTitle, PageHeader, PrimaryButton, StatCard, ViewAll } from "@/components/ui";
import { CRUMB, CapBar, WhActivityFeed } from "@/components/warehouse/common";
import { DonutLegend, GREEN, GREY, ORANGE } from "@/components/widgets";
import { Split } from "@/components/Split";
import { useStore } from "@/lib/store";
import {
  WH_NAME, bayRoom, daysUntil, depositorName, docState, inStore, kgFmt, lateInbound, longStay, openCases, receivingBlocked, releaseChecks, usedKg,
} from "@/lib/warehouse";

function WarehouseOverview() {
  const s = useStore((x) => x);
  const lots = inStore(s);
  const totalKg = lots.reduce((n, l) => n + l.kg, 0);
  const capKg = s.whBays.reduce((n, b) => n + b.capacityKg, 0);
  const expected = s.whInbound.filter((i) => i.status === "Expected");
  const pending = s.whReleases.filter((r) => r.status === "Requested");
  const ready = pending.filter((r) => releaseChecks(s, r).every((c) => c.ok));
  const cases = openCases(s);
  const late = lateInbound(s);
  const docs = s.whDocs.filter((d) => docState(d.expires) !== "Valid");
  const blocked = receivingBlocked(s);
  const zones = [...new Set(s.whBays.map((b) => b.zone))].map((z) => {
    const bays = s.whBays.filter((b) => b.zone === z);
    const cap = bays.reduce((n, b) => n + b.capacityKg, 0);
    const used = bays.reduce((n, b) => n + usedKg(s, b.id), 0);
    return { z, cap, used, pct: Math.round((used / cap) * 100) };
  });
  const byMineral = [...new Set(lots.map((l) => l.mineral))].map((m) => ({ label: m, value: lots.filter((l) => l.mineral === m).reduce((n, l) => n + l.kg, 0) }));

  const alerts = [
    ...(blocked ? [{ tone: "danger", text: `${blocked.name} has expired. Receiving is blocked until it's renewed.`, href: "/warehouse/documents" }] : []),
    ...late.map((i) => ({ tone: "danger", text: `${i.lotId} from ${i.transporter} is late (ETA ${i.eta}).`, href: `/warehouse/receiving/${i.id}` })),
    ...s.whInbound.filter((i) => i.status === "Expected" && i.offRoute).map((i) => ({ tone: "danger", text: `${i.vehicle} carrying ${i.lotId} left its planned route (${i.route}).`, href: `/warehouse/receiving/${i.id}` })),
    ...cases.map((c) => ({ tone: "pending", text: `${c.kind} on ${c.lotId}: ${c.status.toLowerCase()}.`, href: "/warehouse/discrepancies" })),
    ...zones.filter((z) => z.pct >= 80).map((z) => ({ tone: z.pct >= 95 ? "danger" : "pending", text: `${z.z} is ${z.pct}% full.`, href: "/warehouse/bays" })),
    ...longStay(s).map((l) => ({ tone: "pending", text: `${l.id} has been in store over 90 days.`, href: `/warehouse/stock/${l.id}` })),
    ...docs.filter((d) => d !== blocked).map((d) => ({ tone: docState(d.expires) === "Expired" ? "danger" : "pending", text: `${d.name} ${docState(d.expires) === "Expired" ? "has expired" : `expires in ${daysUntil(d.expires)} days`}.`, href: "/warehouse/documents" })),
  ];

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Warehouse Overview"
        subtitle={`${WH_NAME}: what is arriving, in store and leaving today.`}
        actions={<Link href="/warehouse/receiving"><PrimaryButton icon={IconTruckDelivery}>Receive a lot</PrimaryButton></Link>}
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <Link href="/warehouse/stock"><StatCard icon={IconBox} tone="green" label="In store" value={kgFmt(totalKg)} deltaDir="none" delta="" note={`${lots.length} lots`} spark={[5, 6, 6, 7, 8, 8, 9]} /></Link>
        <Link href="/warehouse/bays"><StatCard icon={IconLayoutGrid} tone="orange" label="Capacity used" value={`${Math.round((totalKg / capKg) * 100)}%`} deltaDir="none" delta="" note={`${kgFmt(capKg - totalKg)} free`} spark={[4, 5, 5, 6, 6, 7, 7]} /></Link>
        <Link href="/warehouse/receiving"><StatCard icon={IconTruckDelivery} tone="green" label="Arriving" value={expected.length} deltaDir="none" delta="" note={late.length ? `${late.length} late` : "on schedule"} spark={[2, 3, 2, 4, 3, 3, 3]} /></Link>
        <Link href="/warehouse/releases"><StatCard icon={IconTruckLoading} tone="orange" label="Releases waiting" value={pending.length} deltaDir="none" delta="" note={`${ready.length} ready to go`} spark={[1, 2, 2, 3, 2, 3, 3]} /></Link>
        <Link href="/warehouse/discrepancies"><StatCard icon={IconAlertTriangle} tone="gray" label="Open cases" value={cases.length} deltaDir="none" delta="" note="holds and disputes" spark={[3, 2, 3, 2, 2, 1, 1]} /></Link>
      </div>

      <Split cols="xl:grid-cols-[1fr_400px]">
        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconAlertTriangle}>Needs attention</CardTitle>
            <ul className="mt-4 space-y-2">
              {alerts.map((a, i) => (
                <li key={i}>
                  <Link href={a.href} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm hover:brightness-95 ${a.tone === "danger" ? "bg-danger-soft text-danger" : "bg-accent-soft text-[#9a4a12]"}`}>
                    <IconAlertTriangle className="size-4 shrink-0" /> {a.text}
                  </Link>
                </li>
              ))}
              {alerts.length === 0 && <li className="rounded-2xl bg-primary-soft px-4 py-3 text-sm text-[#1F5B3A]">All clear: nothing needs attention.</li>}
            </ul>
          </Card>

          <Card className="p-5">
            <CardTitle icon={IconTruckDelivery} action={<ViewAll href="/warehouse/receiving" />}>Arriving</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {expected.map((i) => (
                <li key={i.id}>
                  <Link href={`/warehouse/receiving/${i.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-[#1F5B3A]">
                    <span><b className="font-medium">{i.lotId}</b> · {i.mineral} · {kgFmt(i.dispatchedKg)}<span className="block text-xs text-ink/60">{i.transporter} · {i.vehicle} · seal {i.seal}</span></span>
                    <span className={daysUntil(i.eta) < 0 ? "font-medium text-danger" : "text-ink/70"}><IconClock className="mr-1 inline size-4" />ETA {i.eta}</span>
                  </Link>
                </li>
              ))}
              {expected.length === 0 && <li className="py-3 text-ink/60">Nothing on the way.</li>}
            </ul>
          </Card>

          <Card className="p-5">
            <CardTitle icon={IconTruckLoading} action={<ViewAll href="/warehouse/releases" />}>Releases waiting</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {pending.map((r) => {
                const failed = releaseChecks(s, r).filter((c) => !c.ok);
                return (
                  <li key={r.id}>
                    <Link href={`/warehouse/releases/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-[#1F5B3A]">
                      <span><b className="font-medium">{r.id}</b> · {r.lotId} to {r.destination}<span className="block text-xs text-ink/60">Requested by {depositorName(s, r.requestedBy)}</span></span>
                      <span className={failed.length ? "text-danger" : "text-[#1F5B3A]"}>{failed.length ? `Blocked: ${failed[0].label.toLowerCase()}` : "Ready to hand over"}</span>
                    </Link>
                  </li>
                );
              })}
              {pending.length === 0 && <li className="py-3 text-ink/60">No release requests.</li>}
            </ul>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconLayoutGrid} action={<ViewAll href="/warehouse/bays" />}>Capacity by zone</CardTitle>
            <ul className="mt-4 space-y-3 text-sm">
              {zones.map((z) => (
                <li key={z.z}>
                  <span className="mb-1 flex justify-between"><span>{z.z}</span><span className="text-ink/70">{kgFmt(z.used)} / {kgFmt(z.cap)}</span></span>
                  <CapBar pct={z.pct} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink/55">Warnings at 80% and 95%. Free in the busiest bay: {kgFmt(Math.min(...s.whBays.map((b) => bayRoom(s, b.id))))}.</p>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconBox}>Stock by mineral</CardTitle>
            <DonutLegend center={kgFmt(totalKg)} sub="in store" segments={byMineral.map((m, i) => ({ ...m, color: [GREEN, ORANGE, GREY, "#94A3B8", "#F7C08A"][i % 5] }))} />
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconCertificate} action={<ViewAll href="/warehouse/documents" />}>Licences</CardTitle>
            <ul className="mt-3 space-y-2 text-sm">
              {s.whDocs.slice(0, 4).map((d) => (
                <li key={d.id} className="flex justify-between gap-3">
                  <span>{d.name}</span>
                  <span className={docState(d.expires) === "Valid" ? "text-ink/60" : "font-medium text-danger"}>{docState(d.expires) === "Expired" ? "Expired" : `${daysUntil(d.expires)} d`}</span>
                </li>
              ))}
            </ul>
          </Card>
          <WhActivityFeed />
        </div>
      </Split>
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="warehouse">
      <WarehouseOverview />
    </FirstTimeGate>
  );
}
