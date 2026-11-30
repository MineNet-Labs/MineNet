"use client";

import { IconClock, IconQrcode } from "@tabler/icons-react";
import { Card, PageHeader } from "@/components/ui";
import { Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { CRUMB, Confirmations, RouteLine, TripCard, useTransport } from "@/components/transporter/common";
import { stageOf } from "@/lib/transport";

const FLOW = [
  ["Gate release", "HQ released the movement and the site released the cargo (Confirmations 1 and 2)."],
  ["Scan the waybill", "Scan the waybill QR, and the ITSCI / RMTS bag tags if you want to check each bag."],
  ["Check the cargo", "Count the bags or drums, check every security seal, confirm your plate."],
  ["Accept & start transit", "Custody passes to you and a timestamped pickup proof is anchored."],
];

/** Trips waiting at a gate: the custody transfer from the site (or HQ warehouse) to the driver. */
export default function PickupPage() {
  const { me, active } = useTransport();
  const ready = active.filter((t) => stageOf(t) === "Ready for pickup");
  const waiting = active.filter((t) => stageOf(t) === "Awaiting release");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Pickup & Custody Acceptance" subtitle="Take custody at the site gate or HQ warehouse. Only the driver and plate registered at dispatch can sign the pickup." />

      <Card className="p-5">
        <ol className="grid gap-4 md:grid-cols-4">
          {FLOW.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-[#1F5B3A]">{i + 1}</span>
              <span className="min-w-0 text-sm">
                <b className="block font-semibold">{t}</b>
                <span className="text-ink/60">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <Panel icon={IconQrcode} title="Ready at the gate" count={ready.length}>
        {ready.length === 0 ? (
          <PanelEmpty>No cargo is released for you yet. Both gate confirmations must be in before you can scan.</PanelEmpty>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {ready.map((t) => (
              <TripCard key={t.id} t={t} meId={me.id} />
            ))}
          </div>
        )}
      </Panel>

      <Panel icon={IconClock} title="Waiting for release" count={waiting.length}>
        {waiting.length === 0 ? (
          <PanelEmpty>Nothing waiting on HQ or the site.</PanelEmpty>
        ) : (
          <ul className="divide-y divide-gray-100">
            {waiting.map((t) => (
              <li key={t.id} className="grid gap-4 px-5 py-4 md:grid-cols-[1fr_1fr_1.2fr] md:items-center">
                <div>
                  <p className="font-mono text-[15px] font-semibold">{t.waybill}</p>
                  <p className="text-sm text-ink/55">{t.units} sealed {t.packaging} · {t.mineral} · {t.plate}</p>
                </div>
                <RouteLine t={t} compact />
                <Confirmations t={t} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
