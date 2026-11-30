"use client";

import { useState } from "react";
import { IconAlertTriangle, IconId, IconShieldCheck, IconSteeringWheel, IconTruck } from "@tabler/icons-react";
import { PageHeader, StatusBadge, type BadgeTone } from "@/components/ui";
import { KpiRow, KpiTile, Panel } from "@/components/ui/RoleCards";
import { CRUMB, DispatcherOnly, useTransport } from "@/components/transporter/common";
import { fmtKg } from "@/lib/data";
import { driverCompliance, vehicleCompliance, type Compliance } from "@/lib/transport";

const tone: Record<Compliance["state"], BadgeTone> = { Verified: "success", Expiring: "pending", Blocked: "danger" };
const label: Record<Compliance["state"], string> = { Verified: "Dispatchable", Expiring: "Renew soon", Blocked: "Blocked from dispatch" };
/** National IDs are shown masked: only the last four digits. */
const maskId = (id: string) => `•••• ${id.replace(/\s+/g, "").slice(-4)}`;

/**
 * Registered trucks and verified drivers. The mining company's dispatch reads
 * the same records, so site managers can only assign trips to trucks with a
 * valid RURA permit, insurance and inspection, driven by a licensed driver.
 */
export default function FleetDriversPage() {
  const { state, dispatcher } = useTransport();
  const [nowMs] = useState(() => Date.now());
  if (!dispatcher) return <DispatcherOnly area="Fleet & Drivers" />;

  const trucks = state.vehicles.map((v) => ({ v, c: vehicleCompliance(v, nowMs), driver: state.drivers.find((d) => d.plate === v.plate) }));
  const drivers = state.drivers.map((d) => ({ d, c: driverCompliance(d, nowMs) }));
  const blocked = trucks.filter((t) => t.c.state === "Blocked").length + drivers.filter((d) => d.c.state === "Blocked").length;
  const expiring = trucks.filter((t) => t.c.state === "Expiring").length + drivers.filter((d) => d.c.state === "Expiring").length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Fleet & Drivers" subtitle="Your registered trucks and verified drivers. Site managers can only dispatch to trucks and drivers whose papers are valid." />

      <KpiRow>
        <KpiTile icon={IconTruck} label="Trucks" value={trucks.length} hint={`${fmtKg(trucks.reduce((n, t) => n + t.v.capacityKg, 0))} total capacity`} />
        <KpiTile icon={IconSteeringWheel} label="Drivers" value={drivers.length} hint={`${drivers.filter((d) => d.c.state !== "Blocked").length} licensed`} />
        <KpiTile icon={IconAlertTriangle} label="Renew within 30 days" value={expiring} hint={expiring ? "Permits, insurance or licences" : "Nothing due"} alert={expiring > 0} />
        <KpiTile icon={IconShieldCheck} label="Blocked from dispatch" value={blocked} hint={blocked ? "Expired papers" : "All dispatchable"} alert={blocked > 0} />
      </KpiRow>

      <Panel icon={IconTruck} title="Trucks" count={trucks.length}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-head">
              <tr>{["Plate", "Vehicle", "Capacity", "RURA permit", "Insurance", "Inspection", "Assigned driver", "Dispatch"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {trucks.map(({ v, c, driver }) => (
                <tr key={v.plate} className="border-t border-gray-100 align-top">
                  <td className="px-4 py-3.5 font-mono font-medium">{v.plate}</td>
                  <td className="px-4 py-3.5">{v.model}<span className="block text-xs text-ink/55">{v.gpsUnit}</span></td>
                  <td className="px-4 py-3.5 tabular-nums">{fmtKg(v.capacityKg)}</td>
                  <td className="px-4 py-3.5">{v.ruraPermit}<span className="block text-xs text-ink/55">until {v.permitExpires}</span></td>
                  <td className="px-4 py-3.5">{v.insuranceExpires}</td>
                  <td className="px-4 py-3.5">{v.inspectionExpires}</td>
                  <td className="px-4 py-3.5">{driver ? driver.name : "—"}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge tone={tone[c.state]}>{label[c.state]}</StatusBadge>
                    {c.issues.map((i) => (
                      <span key={i} className={`mt-1 block text-xs ${c.state === "Blocked" ? "text-danger" : "text-ink/60"}`}>{i}</span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel icon={IconId} title="Drivers" count={drivers.length}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-head">
              <tr>{["Driver", "National ID", "Driving licence", "Licence valid until", "Assigned vehicle", "Phone", "Status"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {drivers.map(({ d, c }) => (
                <tr key={d.id} className="border-t border-gray-100 align-top">
                  <td className="px-4 py-3.5 font-medium">{d.name}<span className="block font-mono text-xs font-normal text-ink/55">{d.id}</span></td>
                  <td className="px-4 py-3.5 font-mono text-xs">{maskId(d.nationalId)}</td>
                  <td className="px-4 py-3.5">{d.licence}<span className="block text-xs text-ink/55">Class {d.licenceClass}</span></td>
                  <td className="px-4 py-3.5">{d.licenceExpires}</td>
                  <td className="px-4 py-3.5 font-mono text-xs">{d.plate}</td>
                  <td className="px-4 py-3.5">{d.phone}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge tone={tone[c.state]}>{c.state === "Verified" ? "Verified" : label[c.state]}</StatusBadge>
                    {c.issues.map((i) => (
                      <span key={i} className={`mt-1 block text-xs ${c.state === "Blocked" ? "text-danger" : "text-ink/60"}`}>{i}</span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-gray-100 px-5 py-3 text-xs text-ink/55">National IDs are verified once at registration and shown masked. Changes go through the company&apos;s compliance review.</p>
      </Panel>
    </>
  );
}
