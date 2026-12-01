"use client";

import { useParams } from "next/navigation";
import { IconPrinter, IconShieldCheck } from "@tabler/icons-react";
import { Card } from "@/components/ui";
import { DetailHeader, NotFound } from "@/components/DetailShell";
import { QrCode } from "@/components/ui/QrCode";
import { StageBadge, transitQr, useTransport } from "@/components/transporter/common";
import { fmtKg } from "@/lib/data";
import { driverName, fmtTime, stageOf, tripsOf } from "@/lib/transport";
import { transitCertOf } from "@/lib/cover";

/**
 * The QR transit permit, large enough to scan through a cab window. It is
 * drawn from data already on the phone, so it works without signal.
 */
export default function TransitPassPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).toUpperCase();
  const { state, company } = useTransport();
  const t = tripsOf(state).find((x) => x.id === id);
  if (!t) return <NotFound what="Trip" id={id} back="/transporter/transit" backLabel="live transit" />;
  const driver = state.drivers.find((d) => d.id === t.driverId);
  const stage = stageOf(t);
  // Cargo-in-Transit Cover Certificate attached to the waybill (no insured value shown to the driver).
  const cert = transitCertOf(state, t);
  const insurer = cert && state.parties.find((p) => p.id === cert.insurerId);
  const valid = stage === "In transit" || stage === "Arrived";

  const rows: [string, React.ReactNode][] = [
    ["Waybill", <span key="w" className="font-mono">{t.waybill}</span>],
    ["Lot", <span key="l" className="font-mono">{t.lotId}</span>],
    ["Cargo", `${t.units} sealed ${t.packaging} · ${t.mineral} · ${fmtKg(t.grossKg)} gross`],
    ["Security seal", <span key="s" className="font-mono">{t.seal}</span>],
    ["Vehicle", <span key="v" className="font-mono">{t.plate}</span>],
    ["Driver", `${driverName(state, t.driverId)} · licence ${driver?.licence ?? "—"}`],
    ["Carrier", `${company?.name ?? "—"} · ${company?.licence ?? ""}`],
    ["From → to", `${t.pickup.name} → ${t.dropoff.name}`],
    ["Picked up", t.pickedUp ? fmtTime(t.pickedUp.at) : "Not yet"],
    ["Pickup proof", <span key="h" className="font-mono text-xs break-all">{t.pickedUp?.txHash ?? "—"}</span>],
    ["Cargo insurance", cert ? `${cert.id} · ${insurer?.name ?? "Insurer"} · ${cert.status === "Active" ? "valid in transit" : "closed on delivery"}` : "Issued at pickup"],
  ];

  return (
    <>
      <div className="print:hidden">
        <DetailHeader
          back={`/transporter/transit?trip=${t.id}`}
          backLabel="Live transit"
          title="Transit permit"
          badge={<StageBadge stage={stage} />}
          actions={
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium hover:bg-page">
              <IconPrinter className="size-4" /> Print
            </button>
          }
        />
      </div>

      <Card className="mx-auto max-w-4xl overflow-hidden">
        <div className={`flex items-center gap-3 px-6 py-4 text-white ${valid ? "bg-[#1F5B3A]" : "bg-ink/70"}`}>
          <IconShieldCheck className="size-6" />
          <div>
            <p className="text-lg font-semibold">{valid ? "Authorised mineral transport" : "Not in transit"}</p>
            <p className="text-sm text-white/80">MineNet digital transit permit · tagged under ITSCI / RMTS</p>
          </div>
        </div>
        <div className="grid gap-8 p-6 md:grid-cols-[auto_1fr] md:items-start">
          <div className="mx-auto text-center">
            <QrCode value={transitQr(t)} label={`Transit permit ${t.waybill}`} className="size-64 rounded-xl ring-1 ring-gray-200 sm:size-72" />
            <p className="mt-2 font-mono text-sm text-ink/60">{t.waybill}</p>
          </div>
          <dl className="divide-y divide-gray-100 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[140px_1fr] sm:gap-4">
                <dt className="text-ink/55">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="border-t border-gray-100 px-6 py-4 text-xs text-ink/55">
          For police, RMB and RRA patrols: scanning the code returns the waybill, plate, driver and seal, which must match this vehicle and the seal on the cargo. Commercial terms are not part of the permit.
        </p>
      </Card>
    </>
  );
}
