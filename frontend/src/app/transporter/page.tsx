"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import { IconAlertTriangle, IconCircleCheck, IconEyeOff, IconInbox, IconPackage, IconQrcode, IconRoute, IconTruck } from "@tabler/icons-react";
import { firstName, PageHeader, StatusBadge } from "@/components/ui";
import { KpiRow, KpiTile, LinkRows, Panel, PanelEmpty, type AttentionItem } from "@/components/ui/RoleCards";
import { CRUMB, TripCard, byUrgency, useTransport } from "@/components/transporter/common";
import { fmtKg } from "@/lib/data";
import { fmtRel, isSilent, nowMs, silentMinutes, stageOf } from "@/lib/transport";

/** Home: the trips dispatched to this driver, waiting for pickup or on the road. */
function ActiveTripsPage() {
  const { me, company, vehicle, trips, active, incidents, cached } = useTransport();
  const count = (st: string) => trips.filter((t) => stageOf(t) === st).length;
  const monthAgo = nowMs() - 30 * 86_400_000;
  const delivered = trips.filter((t) => t.delivered && t.delivered.at > monthAgo);
  const queue = [...active].sort(byUrgency);
  const ready = count("Ready for pickup");
  const arrived = count("Arrived");

  const attention: AttentionItem[] = [
    ...active.filter((t) => stageOf(t) === "Ready for pickup" && t.driverId === me.id).map((t) => ({ key: `p-${t.id}`, href: `/transporter/pickup/${t.id}`, text: `Pick up ${t.waybill}`, meta: `${t.pickup.name} · ${t.units} ${t.packaging} ${t.mineral}`, aside: <StatusBadge tone="pending">Gate ready</StatusBadge> })),
    ...active.filter((t) => stageOf(t) === "Arrived").map((t) => ({ key: `a-${t.id}`, href: `/transporter/deliveries?trip=${t.id}`, text: `Hand over ${t.waybill}`, meta: `${t.dropoff.name} · arrived ${fmtRel(t.arrived!.at)}`, aside: <StatusBadge tone="pending">Receiver</StatusBadge> })),
    ...active.filter(isSilent).map((t) => ({ key: `s-${t.id}`, href: `/transporter/transit?trip=${t.id}`, text: `Check in on ${t.waybill}`, meta: `No position for ${silentMinutes(t)} min. HQ sees this as an unexplained stop.`, aside: <StatusBadge tone="danger">Silent</StatusBadge> })),
    ...incidents.filter((i) => i.status === "Open").map((i) => ({ key: `i-${i.id}`, href: "/transporter/incidents", text: `${i.kind} · ${i.id}`, meta: `Reported ${fmtRel(i.at)}, waiting for HQ`, aside: <StatusBadge tone="danger">Open</StatusBadge> })),
    ...(cached ? [{ key: "cache", href: "/transporter/transit", text: `${cached} record${cached === 1 ? "" : "s"} cached on this phone`, meta: "Sent automatically when signal returns.", aside: <StatusBadge tone="neutral">Offline</StatusBadge> }] : []),
  ];

  return (
    <>
      <PageHeader crumb={CRUMB} title={`Hey there, ${firstName(me.name)}!`} subtitle={`Welcome back, here are your trips · ${me.plate} · ${company?.name ?? ""}. Trips assigned to your driver ID and vehicle by the site manager or HQ logistics.`} />

      <KpiRow>
        <KpiTile icon={IconQrcode} label="Ready for pickup" value={ready} hint={ready ? "Both gate confirmations in" : "Nothing at the gate"} href="/transporter/pickup" />
        <KpiTile icon={IconTruck} label="In transit" value={count("In transit")} hint={active.some(isSilent) ? "A trip has gone silent" : `${fmtKg(active.filter((t) => stageOf(t) === "In transit").reduce((n, t) => n + t.grossKg, 0))} on the road`} alert={active.some(isSilent)} href="/transporter/transit" />
        <KpiTile icon={IconInbox} label="Awaiting receiver" value={arrived} hint={arrived ? "Show your handover QR" : "None at a destination"} href="/transporter/deliveries" />
        <KpiTile icon={IconCircleCheck} label="Delivered (30 days)" value={delivered.length} hint={`${fmtKg(delivered.reduce((n, t) => n + t.delivered!.kgReceived, 0))} handed over`} href="/transporter/deliveries" />
      </KpiRow>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2" icon={IconRoute} title="Dispatch queue" count={queue.length}>
          {queue.length === 0 ? (
            <PanelEmpty>No trips assigned. A trip appears here once the site manager or HQ logistics dispatches a lot to your vehicle.</PanelEmpty>
          ) : (
            <div className="grid gap-4 p-5 md:grid-cols-2">
              {queue.map((t) => (
                <TripCard key={t.id} t={t} meId={me.id} />
              ))}
            </div>
          )}
        </Panel>

        <div className="grid content-start gap-5">
          <Panel icon={IconAlertTriangle} title="Needs your attention" count={attention.length} urgent={attention.some((a) => a.key.startsWith("s-") || a.key.startsWith("i-"))}>
            <LinkRows max={6} empty="Nothing needs you right now." items={attention} />
          </Panel>

          <Panel icon={IconTruck} title="Your vehicle & licence">
            <dl className="divide-y divide-gray-100 text-sm">
              {[
                ["Driver ID", <span key="d" className="font-mono">{me.id}</span>],
                ["Licence", `${me.licence} · class ${me.licenceClass}`],
                ["Vehicle", `${me.plate} · ${vehicle?.model ?? "—"}`],
                ["Capacity", vehicle ? fmtKg(vehicle.capacityKg) : "—"],
                ["GPS unit", vehicle?.gpsUnit ?? "—"],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex min-h-[52px] items-center justify-between gap-4 px-5 py-2.5">
                  <dt className="text-ink/55">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="flex items-start gap-2 border-t border-gray-100 px-5 py-3 text-xs text-ink/55">
              <IconPackage className="mt-0.5 size-4 shrink-0" /> Only this driver ID and plate can sign a pickup. Trips and bags are added by dispatch, never from this portal.
            </p>
            <p className="flex items-start gap-2 border-t border-gray-100 px-5 py-3 text-xs text-ink/55">
              <IconEyeOff className="mt-0.5 size-4 shrink-0" /> Buyer prices, contract values and royalties are not shared with transport.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="transporter">
      <ActiveTripsPage />
    </FirstTimeGate>
  );
}
