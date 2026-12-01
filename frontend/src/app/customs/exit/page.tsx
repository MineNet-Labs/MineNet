"use client";

import { useState } from "react";
import { IconArrowRight, IconPlaneDeparture, IconTruckDelivery } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { CaseCard } from "@/components/ui/RoleCards";
import { ChainBadge } from "@/components/inspector/common";
import { CRUMB, useCustoms } from "@/components/customs/common";
import { fmtKg } from "@/lib/data";
import { borderExit, type CustomsCase } from "@/lib/customs";
import { fmtWhen } from "@/lib/regulator";
import type { ExportDecl } from "@/lib/supplyData";

const CARRIERS = ["Emirates SkyCargo", "Qatar Airways Cargo", "RwandAir Cargo", "Bolloré Logistics (truck)", "DHL Global Forwarding", "Spedag Interfreight"];

/** Final custody sign-off: the cargo leaves Rwanda and passes to the international carrier. */
export default function BorderExitPage() {
  const { rows } = useCustoms();
  const [signing, setSigning] = useState<{ d: ExportDecl; c: CustomsCase } | null>(null);
  const ready = rows.filter((r) => r.stage === "Cleared" && r.c);
  const exited = rows.filter((r) => r.c?.exit).sort((a, b) => b.c!.exit!.at - a.c!.exit!.at);
  const air = signing?.c.exitPoint === "Kigali Int'l Airport cargo";

  return (
    <>
      <PageHeader crumb={CRUMB} title="Border Exit & Carrier Handover" subtitle="Record the moment minerals leave Rwanda: customs seal, airway bill or bill of lading, and the truck or flight. You sign the BorderExit checkpoint as the customs authority (Cleared_And_Exported) and custody moves to the carrier." />

      <Card className="p-5">
        <CardTitle icon={IconPlaneDeparture} iconClass="text-[#1F5B3A]">Cleared, waiting to leave</CardTitle>
        {ready.length === 0 ? (
          <Empty>No cleared consignments waiting at the border.</Empty>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {ready.map(({ d, c }) => (
              <li key={d.id}>
                <CaseCard
                  title={d.mineral}
                  id={d.id}
                  badge={<StatusBadge tone="success">Cleared {c!.release ? fmtWhen(c!.release.at) : ""}</StatusBadge>}
                  meta={`${fmtKg(d.qtyKg)} · ${c!.bags} bags · ${d.buyer}, ${d.destination}`}
                  hash={c!.release?.txHash}
                  hashLabel="Release tx"
                  footer={<button onClick={() => setSigning({ d, c: c! })} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary"><IconTruckDelivery className="size-4" /> Sign off exit</button>}
                >
                  <p className="flex items-center gap-2 text-ink/65">{c!.exitPoint} <IconArrowRight className="size-4" /> {d.destination}</p>
                </CaseCard>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="pt-5">
        <div className="px-5"><CardTitle icon={IconTruckDelivery}>Exported</CardTitle></div>
        <div className="mt-4 overflow-x-auto">
          {exited.length === 0 ? <Empty>No exports yet.</Empty> : (
            <table className="w-full min-w-[980px] text-left text-[15px]">
              <TH cols={["Declaration", "Exit", "Transport document", "Carrier · vehicle", "Customs seal", "Signed off", "On-chain"]} />
              <tbody>
                {exited.map(({ d, c }) => (
                  <tr key={d.id} className="border-t border-gray-100">
                    <td className="px-3 py-3.5 font-medium">{d.id}<span className="block text-xs font-normal text-ink/60">{d.mineral} · {fmtKg(d.qtyKg)} · {d.destination}</span></td>
                    <td className="px-3 py-3.5 text-sm">{c!.exitPoint}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{c!.exit!.transportDoc}</td>
                    <td className="px-3 py-3.5 text-sm">{c!.exit!.carrier}<span className="block text-ink/60">{c!.exit!.vehicle}</span></td>
                    <td className="px-3 py-3.5 font-mono text-xs">{c!.exit!.seal}</td>
                    <td className="px-3 py-3.5 text-sm">{c!.exit!.by}<span className="block text-ink/60">{fmtWhen(c!.exit!.at)}</span></td>
                    <td className="px-3 py-3.5"><ChainBadge state="confirmed" hash={c!.exit!.txHash} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="h-5" />
      </Card>

      {signing && (
        <Modal
          title={`Border exit · ${signing.d.id}`}
          subtitle={`${signing.c.exitPoint}. After sign-off the lot is Cleared_And_Exported and custody passes to the carrier. This cannot be undone.`}
          onClose={() => setSigning(null)}
          footer={<><CancelButton onClick={() => setSigning(null)} /><button type="submit" form="exit-form" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Sign off & anchor</button></>}
        >
          <form
            id="exit-form"
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              const r = borderExit(signing.d.id, { seal: v.seal.trim(), transportDoc: `${air ? "AWB" : "B/L"} ${v.doc.trim()}`, carrier: v.carrier, vehicle: v.vehicle.trim() });
              if (!r.ok) return toast(r.error ?? "Could not sign off", "error");
              toast(`${signing.d.id} exported · custody with ${v.carrier}`);
              setSigning(null);
            }}
          >
            <Field label="Customs seal number"><input name="seal" required defaultValue="RRA-SL-" className={`${inputClass} font-mono`} /></Field>
            <Field label={air ? "Airway bill (AWB)" : "Bill of lading / CMR"}><input name="doc" required placeholder={air ? "176-44120985" : "MBA-2026-0412"} className={`${inputClass} font-mono`} /></Field>
            <Field label="Carrier / freight forwarder"><Select name="carrier" defaultValue={air ? CARRIERS[0] : CARRIERS[3]}>{CARRIERS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label={air ? "Flight number" : "Truck plate"}><input name="vehicle" required placeholder={air ? "EK 9763" : "RAD 412 K"} className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
