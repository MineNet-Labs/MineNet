"use client";

import { useState } from "react";
import { IconMapPin, IconTruck } from "@tabler/icons-react";
import { PageHeader, toast } from "@/components/ui";
import { ChainGate, Go, In, Panel, StorageNotice, useMe, FilePicker, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { Addr, ChainStatus, LotLink } from "@/components/explorer/common";
import { C, id, kgToGrams } from "@/lib/chain/contracts";
import { fmtGrams, fmtTime, useSubgraph } from "@/lib/subgraph";

type Shipment = {
  id: string;
  status: string;
  onHold: boolean;
  eta: string;
  createdAt: string;
  checkpointCount: number;
  shipper: { id: string };
  consignee: { id: string };
  lots: { id: string; mineralName: string | null; quantity: string }[];
};
const QUERY = `query($me: String!) {
  shipments(where: { carrier: $me }, orderBy: createdAt, orderDirection: desc) {
    id status onHold eta createdAt checkpointCount shipper { id } consignee { id } lots { id mineralName quantity }
  }
}`;

/** The carrier on-chain: weigh and sign the pickup, report the route, declare arrival. */
export default function TransporterOnchainPage() {
  return (
    <>
      <PageHeader title="On-chain shipments" subtitle="Shipments booked to your wallet. Pickup and arrival are signed on Base Sepolia; custody moves with each handover." crumb={{ icon: IconTruck, label: "On-chain" }} />
      <ChainGate what="carry lots">
        <Console />
      </ChainGate>
    </>
  );
}

function Console() {
  const me = useMe();
  const { address } = useChain();
  const { data } = useSubgraph<{ shipments: Shipment[] }>(["carrier-console", address], QUERY, { me: address ?? "" }, { enabled: Boolean(address), refetchMs: 15_000 });
  const [open, setOpen] = useState<string | null>(null);
  const shipments = data?.shipments ?? [];
  return (
    <div className="space-y-5">
      <StorageNotice />
      {!me.has("TRANSPORTER") && <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet does not hold the TRANSPORTER role. RURA (or the licensing institution) registers transport companies on-chain.</p>}
      <Panel title="Your shipments" icon={IconTruck}>
        {!shipments.length ? (
          <p className="text-sm text-ink/60">No shipments booked to this wallet.</p>
        ) : (
          <ul className="grid gap-3">
            {shipments.map((s) => (
              <li key={s.id} className="grid gap-2 rounded-xl border border-gray-100 p-4 text-sm">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">Shipment #{s.id}</span>
                  <span className="flex gap-1.5"><ChainStatus status={s.status} />{s.onHold && <ChainStatus status="SUSPENDED" />}</span>
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-1 text-ink/65">
                  {s.lots.map((l) => <span key={l.id}><LotLink id={l.id} mineral={l.mineralName} /> · {fmtGrams(l.quantity)}</span>)}
                </span>
                <span className="text-ink/65">From <Addr a={s.shipper.id} /> to <Addr a={s.consignee.id} /> · ETA {fmtTime(s.eta)} · {s.checkpointCount} checkpoints</span>
                {!s.onHold && (s.status === "CREATED" || s.status === "IN_TRANSIT") && open !== s.id && (
                  <span><button onClick={() => setOpen(s.id)} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-semibold text-white">{s.status === "CREATED" ? "Confirm pickup" : "Update / declare arrival"}</button></span>
                )}
                {open === s.id && (s.status === "CREATED" ? <Pickup s={s} onDone={() => setOpen(null)} /> : <InTransit s={s} onDone={() => setOpen(null)} />)}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Pickup({ s, onDone }: { s: Shipment; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [w, setW] = useState<Record<string, string>>(Object.fromEntries(s.lots.map((l) => [l.id, String(Number(l.quantity) / 1000)])));
  const [seal, setSeal] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <form
      className="grid gap-3 rounded-2xl bg-page p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const evidenceHash = await anchor("PICKUP", { files, data: { shipment: s.id, weightsKg: w, seal } });
        const res = await send("Confirm pickup", { ...C.delivery, functionName: "confirmPickup", args: [BigInt(s.id), s.lots.map((l) => kgToGrams(w[l.id])), id(`SEAL:${seal}`), evidenceHash] });
        if (res.result === false) toast("Weight or seal did not match: the mismatch is recorded and the shipment is on hold. Do not move the cargo.", "error");
        onDone();
      }}
    >
      <p className="text-sm font-semibold">Weigh every lot and check the seal you were handed.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {s.lots.map((l) => <In key={l.id} label={`Lot #${l.id} weight (kg)`} value={w[l.id]} onChange={(e) => setW({ ...w, [l.id]: e.target.value })} required inputMode="decimal" />)}
        <In label="Seal number" value={seal} onChange={(e) => setSeal(e.target.value)} required />
      </div>
      <FilePicker value={files} onChange={setFiles} docType="WeighbridgeTicket" label="Weighbridge ticket, photos" />
      <div className="flex gap-2"><Go busy={busy === "Confirm pickup"}>Sign pickup</Go><button type="button" onClick={onDone} className="rounded-full border border-gray-200 px-4 text-sm">Cancel</button></div>
    </form>
  );
}

function InTransit({ s, onDone }: { s: Shipment; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [where, setWhere] = useState("");
  return (
    <div className="grid gap-3 rounded-2xl bg-page p-4">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const dataHash = await anchor("TRANSIT_CHECKPOINT", { data: { shipment: s.id, location: where, at: new Date().toISOString() } });
          await send("Record checkpoint", { ...C.delivery, functionName: "recordCheckpoint", args: [BigInt(s.id), id(where), dataHash] });
          setWhere("");
        }}
      >
        <In label="Checkpoint" placeholder="Muhanga weighbridge" value={where} onChange={(e) => setWhere(e.target.value)} required className="min-w-[220px] flex-1" />
        <Go busy={busy === "Record checkpoint"}><IconMapPin className="size-4" /> Record</Go>
      </form>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const evidenceHash = await anchor("ARRIVAL", { data: { shipment: s.id, arrivedAt: new Date().toISOString() } });
          await send("Declare arrival", { ...C.delivery, functionName: "markArrived", args: [BigInt(s.id), evidenceHash] });
          onDone();
        }}
        className="flex gap-2"
      >
        <Go busy={busy === "Declare arrival"}>Arrived at the buyer</Go>
        <button type="button" onClick={onDone} className="rounded-full border border-gray-200 px-4 text-sm">Close</button>
      </form>
    </div>
  );
}
