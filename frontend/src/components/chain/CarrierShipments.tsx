"use client";

// A transport company's shipments on-chain (DeliveryManager), filtered by
// stage, with the steps the carrier wallet signs: pickup (weights + seal),
// checkpoints, ETA changes, exceptions and arrival.

import Link from "next/link";
import { useState } from "react";
import { CancelButton, Card, Empty, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, id, kgToGrams } from "@/lib/chain/contracts";
import { fmtDateTime, fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

export type CarrierShipment = {
  id: string; status: string; onHold: boolean; eta: string; createdAt: string; checkpointCount: number; exceptionCount: number; lastException: string | null;
  pickedUpAt: string | null; arrivedAt: string | null; deliveredAt: string | null; deliveredOnTime: boolean | null; podHash: string | null;
  carrier: { id: string }; shipper: { id: string }; consignee: { id: string }; lots: { id: string; mineralName: string | null; quantity: string }[];
};
export const SHIPMENT_FIELDS = `id status onHold eta createdAt checkpointCount exceptionCount lastException pickedUpAt arrivedAt deliveredAt deliveredOnTime podHash
  carrier { id } shipper { id } consignee { id } lots { id mineralName quantity }`;
export const EXCEPTION_KINDS = ["Delay", "Damage", "Loss", "Tamper", "RouteDeviation", "WeightMismatch", "SealMismatch", "Other"] as const;
const tone: Record<string, BadgeTone> = { CREATED: "pending", IN_TRANSIT: "info", ARRIVED: "info", DELIVERED: "success", CANCELLED: "neutral" };

type Action = "pickup" | "checkpoint" | "eta" | "exception" | "arrive";

/** Shipments carried by the company (`statuses` picks the stage), with the carrier's actions. */
export function CarrierShipments({ org, statuses, empty, single, withExceptions }: { org: string; statuses: string[]; empty: string; single?: string; withExceptions?: boolean }) {
  const { address, busy } = useChain();
  const [act, setAct] = useState<{ s: CarrierShipment; a: Action } | null>(null);
  const { data, refetch } = useSubgraph<{ shipments: CarrierShipment[] }>(
    ["carrier-shipments", org, statuses.join(","), single ?? ""],
    single
      ? `query($id: String!) { shipments(where: { id: $id }) { ${SHIPMENT_FIELDS} } }`
      : `query($org: String!, $st: [String!]!) { shipments(first: 300, where: { carrier_: { organization: $org }, status_in: $st }, orderBy: createdAt, orderDirection: desc) { ${SHIPMENT_FIELDS} } }`,
    single ? { id: single } : { org, st: statuses },
    { refetchMs: 15_000 },
  );
  const rows = (data?.shipments ?? []).filter((s) => !withExceptions || s.exceptionCount > 0 || s.onHold);
  const me = address?.toLowerCase();

  return (
    <>
      <Card className="grid gap-3 p-5">
        {!data ? <p className="text-sm text-ink/60">Reading shipments…</p> : rows.length === 0 ? <Empty>{empty}</Empty> : rows.map((s) => {
          const mine = me === s.carrier.id.toLowerCase();
          const open = s.status === "CREATED" || s.status === "IN_TRANSIT";
          const b = (a: Action, label: string, muted = false) => <button key={a} disabled={!!busy || !mine} title={mine ? "" : "Only the carrier wallet on the shipment can sign"} onClick={() => setAct({ s, a })} className={muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{label}</button>;
          return (
            <div key={s.id} className="grid gap-2 rounded-xl border border-gray-100 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/transporter/pickup/${s.id}`} className="font-semibold hover:underline">Shipment #{s.id}</Link>
                <span className="flex gap-1.5"><StatusBadge tone={tone[s.status] ?? "neutral"}>{humanize(s.status)}</StatusBadge>{s.onHold && <StatusBadge tone="danger">On hold</StatusBadge>}</span>
              </div>
              <p className="text-ink/70">{s.lots.map((l) => `Lot #${l.id} ${humanize(l.mineralName)} ${fmtGrams(l.quantity)}`).join(" · ")}</p>
              <p className="text-xs text-ink/60">From {shortHex(s.shipper.id)} to {shortHex(s.consignee.id)} · carrier {shortHex(s.carrier.id)} · ETA {fmtDateTime(s.eta)} · {s.checkpointCount} checkpoints{s.exceptionCount ? ` · ${s.exceptionCount} exceptions (last: ${humanize(s.lastException)})` : ""}</p>
              <p className="text-xs text-ink/60">{s.pickedUpAt && `Picked up ${fmtDateTime(s.pickedUpAt)}`}{s.arrivedAt && ` · arrived ${fmtDateTime(s.arrivedAt)}`}{s.deliveredAt && ` · delivered ${fmtDateTime(s.deliveredAt)}${s.deliveredOnTime === false ? " (late)" : ""}`}</p>
              {open && !s.onHold && (
                <div className="flex flex-wrap gap-2">
                  {s.status === "CREATED" ? b("pickup", "Confirm pickup") : <>{b("checkpoint", "Record checkpoint")}{b("arrive", "Arrived at the buyer")}</>}
                  {b("eta", "Change ETA", true)}
                  {b("exception", "Report a problem", true)}
                </div>
              )}
              {open && s.onHold && <p className="text-xs text-accent">On hold: do not move the cargo until the shipper and buyer, or the regulator, resolve it.</p>}
            </div>
          );
        })}
      </Card>
      {act && <ActionModal s={act.s} a={act.a} onClose={() => setAct(null)} onDone={() => void refetch()} />}
    </>
  );
}

function ActionModal({ s, a, onClose, onDone }: { s: CarrierShipment; a: Action; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const titles: Record<Action, string> = { pickup: "Confirm pickup", checkpoint: "Record checkpoint", eta: "Change ETA", exception: "Report a problem", arrive: "Declare arrival" };
  const notes: Record<Action, string> = {
    pickup: "Weigh every lot and check the seal you were handed. A mismatch is recorded and puts the shipment on hold.",
    checkpoint: "A place on the route (weighbridge, border post). The location is pinned to IPFS; only a counter goes on-chain.",
    eta: "Tell the shipper and buyer when the cargo will now arrive.",
    exception: "Loss or tampering puts the shipment on hold. Attach photos or a police report.",
    arrive: "You hand the lots to the buyer, who then confirms delivery and receipt.",
  };
  const close = () => (onClose(), onDone());
  return (
    <Modal title={`${titles[a]} · shipment #${s.id}`} subtitle={notes[a]} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="ship-act">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form id="ship-act" className="grid gap-4" onSubmit={(e) => {
        const v = formValues(e);
        const sid = BigInt(s.id);
        void (async () => {
          if (a === "pickup") {
            const evidenceHash = await anchor("PICKUP", { files, data: { shipment: s.id, seal: v.seal, weightsKg: Object.fromEntries(s.lots.map((l) => [l.id, v[`w${l.id}`]])) } });
            const res = await send("Confirm pickup", { ...C.delivery, functionName: "confirmPickup", args: [sid, s.lots.map((l) => kgToGrams(v[`w${l.id}`])), id(`SEAL:${v.seal}`), evidenceHash] });
            if (res.result === false) toast("Weight or seal did not match: the mismatch is recorded and the shipment is on hold. Do not move the cargo.", "error");
          } else if (a === "checkpoint") {
            const dataHash = await anchor("TRANSIT_CHECKPOINT", { files, data: { shipment: s.id, location: v.where, note: v.note, at: new Date().toISOString() } });
            await send("Record checkpoint", { ...C.delivery, functionName: "recordCheckpoint", args: [sid, id(v.where), dataHash] });
          } else if (a === "eta") {
            const reasonHash = await anchor("ETA_CHANGE", { data: { shipment: s.id, reason: v.note } });
            await send("Change ETA", { ...C.delivery, functionName: "updateEta", args: [sid, BigInt(Math.floor(new Date(v.eta).getTime() / 1000)), reasonHash] });
          } else if (a === "exception") {
            const evidenceHash = await anchor("SHIPMENT_EXCEPTION", { files, data: { shipment: s.id, kind: v.kind, note: v.note } });
            await send("Report exception", { ...C.delivery, functionName: "reportException", args: [sid, Number(v.kind), evidenceHash] });
          } else {
            const evidenceHash = await anchor("ARRIVAL", { files, data: { shipment: s.id, note: v.note, arrivedAt: new Date().toISOString() } });
            await send("Declare arrival", { ...C.delivery, functionName: "markArrived", args: [sid, evidenceHash] });
          }
        })().then(close).catch(() => {});
      }}>
        {a === "pickup" && <>
          {s.lots.map((l) => <Field key={l.id} label={`Lot #${l.id} weight (kg)`}><input name={`w${l.id}`} type="number" step="0.001" min="0.001" required defaultValue={Number(l.quantity) / 1000} className={inputClass} /></Field>)}
          <Field label="Seal number"><input name="seal" required className={inputClass} /></Field>
        </>}
        {a === "checkpoint" && <Field label="Checkpoint"><input name="where" required placeholder="Muhanga weighbridge" className={inputClass} /></Field>}
        {a === "eta" && <Field label="New arrival time"><input name="eta" type="datetime-local" required className={inputClass} /></Field>}
        {a === "exception" && <Field label="Problem"><Select name="kind" defaultValue="0">{EXCEPTION_KINDS.map((k, i) => <option key={k} value={i}>{humanize(k.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase())}</option>)}</Select></Field>}
        {a !== "pickup" && <Field label={a === "eta" || a === "exception" ? "What happened" : "Note (optional)"}><textarea name="note" rows={2} required={a === "exception"} className={`${inputClass} h-auto py-3`} /></Field>}
        {a !== "eta" && <FilePicker value={files} onChange={setFiles} docType={a === "pickup" ? "WeighbridgeTicket" : "Transport evidence"} label={a === "pickup" ? "Weighbridge ticket, photos" : "Photos or documents (optional)"} />}
      </form>
    </Modal>
  );
}
