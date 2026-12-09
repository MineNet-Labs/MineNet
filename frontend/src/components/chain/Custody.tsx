"use client";

// Custody on-chain, for whoever holds lots: warehouses, refineries, customs.
// Incoming handovers are confirmed with LotPassport.confirmCustodyTransfer;
// held lots get stage checkpoints (SupplyChain.recordCheckpoint), handovers
// (initiateCustodyTransfer), a customs agent (SupplyChain.assign) and tags.

import Link from "next/link";
import { useState } from "react";
import { CancelButton, Card, Empty, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, Condition, id, kgToGrams } from "@/lib/chain/contracts";
import { fmtDateTime, fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { isAddress, zeroHash, type Address } from "viem";

/** SupplyChainLib.CheckpointType, in order. */
export const CHECKPOINTS = ["Weighing", "Pickup", "Arrival", "WarehouseIn", "WarehouseOut", "ProcessingIn", "Inspection", "CustomsDeclared", "CustomsReleased", "BorderExit"] as const;
export type CheckpointName = (typeof CHECKPOINTS)[number];
const CP_LABEL: Partial<Record<CheckpointName, string>> = { WarehouseIn: "Check in (weigh)", WarehouseOut: "Check out (weigh)", ProcessingIn: "Record processing input", CustomsDeclared: "Declare to customs", CustomsReleased: "Release from customs", BorderExit: "Record border exit" };

export type HeldLot = { id: string; mineralName: string | null; quantity: string; status: string; customsStatus: string; customsHold: boolean; frozen: boolean; escrowLocked: boolean; owner: { id: string }; custodian: { id: string } | null; updatedAt: string };
export const HELD_FIELDS = "id mineralName quantity status customsStatus customsHold frozen escrowLocked owner { id } custodian { id } updatedAt";

/** Lots handed to this wallet and waiting for its confirmation. */
export function IncomingHandovers({ me }: { me: Address }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [receiving, setReceiving] = useState<{ tokenId: string; from: string } | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const { data, refetch } = useSubgraph<{ passportEntries: { id: string; actor: string; timestamp: string; lot: { id: string; mineralName: string | null; quantity: string; custodian: { id: string } | null } }[] }>(
    ["incoming-custody", me],
    `query($me: Bytes!) { passportEntries(first: 100, where: { eventName: "CUSTODY_INITIATED", counterparty: $me }, orderBy: timestamp, orderDirection: desc) { id actor timestamp lot { id mineralName quantity custodian { id } } } }`,
    { me: me.toLowerCase() },
    { refetchMs: 15_000 },
  );
  const seen = new Set<string>();
  const pending = (data?.passportEntries ?? []).filter((e) => e.lot.custodian?.id.toLowerCase() !== me.toLowerCase() && !seen.has(e.lot.id) && seen.add(e.lot.id));

  return (
    <Card className="p-5">
      <p className="mb-3 font-semibold">Handed to you, waiting for your confirmation</p>
      {!data ? <p className="text-sm text-ink/60">Reading…</p> : pending.length === 0 ? <Empty>No incoming lots.</Empty> : (
        <ul className="grid gap-2 text-sm">
          {pending.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 px-4 py-3">
              <span><Link href={`/explorer/lot/${e.lot.id}`} className="font-medium underline">Lot #{e.lot.id}</Link> {humanize(e.lot.mineralName)} · {fmtGrams(e.lot.quantity)}<span className="block text-xs text-ink/60">from {shortHex(e.actor)} · {fmtDateTime(e.timestamp)}</span></span>
              <button disabled={!!busy} onClick={() => setReceiving({ tokenId: e.lot.id, from: e.actor })} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-medium text-white disabled:opacity-40">Confirm receipt</button>
            </li>
          ))}
        </ul>
      )}
      {receiving && (
        <Modal title={`Receive lot #${receiving.tokenId}`} subtitle="Only confirm once the lot is physically with you and its seals are intact. Custody changes on the passport when you sign." onClose={() => setReceiving(null)} footer={<><CancelButton onClick={() => setReceiving(null)} /><SubmitButton form="receive-form">{busy ? "Waiting for wallet…" : "Sign receipt"}</SubmitButton></>}>
          <form id="receive-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            void (async () => {
              const receiptHash = await anchor("CUSTODY_RECEIPT", { files, data: { lot: receiving.tokenId, from: receiving.from, note: v.note } });
              await send("Confirm custody", { ...C.passport, functionName: "confirmCustodyTransfer", args: [BigInt(receiving.tokenId), receiptHash] });
            })().then(() => (setReceiving(null), setFiles([]), void refetch())).catch(() => {});
          }}>
            <Field label="Receipt note (optional)"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} placeholder="Seal numbers, packaging, condition" /></Field>
            <FilePicker value={files} onChange={setFiles} docType="Goods received note" label="Goods received note, photos (optional)" />
          </form>
        </Modal>
      )}
    </Card>
  );
}

export type LotAct = { lot: HeldLot; kind: "checkpoint"; cp: CheckpointName } | { lot: HeldLot; kind: "handover" | "assign" | "tag" | "hold" | "lift" | "flag" };
type Act = LotAct;

/** Lots in the company's custody, with the checkpoints this portal records and handover tools. */
export function HeldLots({ org, checkpoints, filter, empty, title = "Lots in your custody", extra }: { org: string; checkpoints: CheckpointName[]; filter?: (l: HeldLot) => boolean; empty: string; title?: string; extra?: ("assign" | "tag")[] }) {
  const { busy } = useChain();
  const [act, setAct] = useState<Act | null>(null);
  const { data, refetch } = useSubgraph<{ lots: HeldLot[] }>(["held-lots", org], `query($org: String!) { lots(first: 500, where: { custodian_: { organization: $org } }, orderBy: updatedAt, orderDirection: desc) { ${HELD_FIELDS} } }`, { org }, { refetchMs: 15_000 });
  const lots = (data?.lots ?? []).filter((l) => l.status !== "CONSUMED" && (!filter || filter(l)));
  const btn = (key: string, label: string, run: () => void, muted = false) => <button key={key} disabled={!!busy} onClick={run} className={muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{label}</button>;
  return (
    <Card className="overflow-x-auto px-2 py-4">
      <p className="px-3 pb-3 font-semibold">{title}</p>
      {!data ? <p className="px-3 text-sm text-ink/60">Reading lots…</p> : lots.length === 0 ? <Empty>{empty}</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Lot", "Quantity", "Owner", "Customs", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {lots.map((l) => (
              <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                <td className="px-3 py-3 font-medium"><Link href={`/explorer/lot/${l.id}`} className="hover:underline">Lot #{l.id}</Link><span className="block text-xs font-normal text-ink/60">{humanize(l.mineralName)}</span></td>
                <td className="px-3">{fmtGrams(l.quantity)}</td>
                <td className="px-3 font-mono text-xs">{shortHex(l.owner.id)}</td>
                <td className="px-3">{humanize(l.customsStatus)}{l.customsHold && <StatusBadge tone="danger">Hold</StatusBadge>}</td>
                <td className="px-3"><span className="flex flex-wrap gap-1"><StatusBadge tone="info">{humanize(l.status)}</StatusBadge>{l.frozen && <StatusBadge tone="danger">Frozen</StatusBadge>}{l.escrowLocked && <StatusBadge tone="pending">Escrow</StatusBadge>}</span></td>
                <td className="px-3">
                  <span className="flex flex-wrap justify-end gap-2">
                    {checkpoints.map((cp) => btn(cp, CP_LABEL[cp] ?? humanize(cp), () => setAct({ lot: l, kind: "checkpoint", cp })))}
                    {extra?.includes("assign") && btn("assign", "Assign customs agent", () => setAct({ lot: l, kind: "assign" }), true)}
                    {extra?.includes("tag") && btn("tag", "Bind tag", () => setAct({ lot: l, kind: "tag" }), true)}
                    {btn("handover", "Hand over", () => setAct({ lot: l, kind: "handover" }), true)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {act && <LotActModal act={act} onClose={() => setAct(null)} onDone={() => void refetch()} />}
    </Card>
  );
}

/** The signed form behind every custody, checkpoint and customs action on a lot. */
export function LotActModal({ act, onClose, onDone }: { act: Act; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const l = act.lot;
  const tokenId = BigInt(l.id);
  const cp = act.kind === "checkpoint" ? act.cp : null;
  const weighed = cp && cp !== "CustomsReleased" && cp !== "BorderExit";
  const reasoned = act.kind === "hold" || act.kind === "lift" || act.kind === "flag";
  const REASON_TITLE = { hold: "Place a customs hold", lift: "Lift the customs hold", flag: "Flag the lot" } as const;
  const REASON_NOTE = { hold: "The lot cannot be released or exit until customs lifts the hold.", lift: "State how the issue was resolved.", flag: "Freezes the lot until a regulator resolves the flag. Say what is wrong and attach evidence." } as const;
  const title = cp ? `${CP_LABEL[cp] ?? humanize(cp)} · lot #${l.id}` : reasoned ? `${REASON_TITLE[act.kind as keyof typeof REASON_TITLE]} · lot #${l.id}` : act.kind === "handover" ? `Hand over lot #${l.id}` : act.kind === "assign" ? `Customs agent · lot #${l.id}` : `Bind tag · lot #${l.id}`;
  const note = reasoned ? REASON_NOTE[act.kind as keyof typeof REASON_NOTE] : cp ? "Recorded on the lot's supply chain log. A weight far from the reference raises a discrepancy flag automatically." : act.kind === "handover" ? "Names the next custodian (transporter, warehouse, refinery, customs or buyer). Custody moves only when they confirm." : act.kind === "assign" ? "The customs agent's wallet. They declare the lot and record border exit." : "The tag's printed code; only its hash goes on-chain. A lot gets one tag; replacing it needs a reason.";
  return (
    <Modal title={title} subtitle={note} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="lot-act">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form id="lot-act" className="grid gap-4" onSubmit={(e) => {
        const v = formValues(e);
        if ((act.kind === "handover" || act.kind === "assign") && !isAddress(v.to)) return toast("Enter a wallet address", "error");
        void (async () => {
          if (cp) {
            const evidenceHash = await anchor(`CHECKPOINT_${cp.toUpperCase()}`, { files, data: { lot: l.id, note: v.note, location: v.location } });
            await send(CP_LABEL[cp] ?? humanize(cp), {
              ...C.supplyChain,
              functionName: "recordCheckpoint",
              args: [{ tokenId, cpType: CHECKPOINTS.indexOf(cp), measuredQty: weighed ? kgToGrams(v.kg) : BigInt(0), condition: Condition[v.condition as keyof typeof Condition] ?? 0, gradeBps: 0, evidenceHash, locationHash: v.location ? id(v.location) : zeroHash }],
            });
          } else if (reasoned) {
            const hash = await anchor(`CUSTOMS_${act.kind.toUpperCase()}`, { files, data: { lot: l.id, reason: v.reason } });
            const fn = act.kind === "hold" ? "placeCustomsHold" : act.kind === "lift" ? "liftCustomsHold" : "flagLot";
            await send(REASON_TITLE[act.kind as keyof typeof REASON_TITLE], { ...C.supplyChain, functionName: fn, args: [tokenId, hash] });
          } else if (act.kind === "handover") {
            const evidenceHash = await anchor("CUSTODY_HANDOVER", { files, data: { lot: l.id, to: v.to, note: v.note } });
            await send("Hand over custody", { ...C.passport, functionName: "initiateCustodyTransfer", args: [tokenId, v.to as Address, evidenceHash] });
          } else if (act.kind === "assign") {
            await send("Assign customs agent", { ...C.supplyChain, functionName: "assign", args: [tokenId, v.to as Address] });
          } else {
            await send("Bind tag", { ...C.tags, functionName: "bindTag", args: [tokenId, id(v.tag.trim())] });
          }
        })().then(() => (onClose(), onDone())).catch(() => {});
      }}>
        {weighed && <Field label="Measured weight (kg)"><input name="kg" type="number" min="0.001" step="0.001" required defaultValue={Number(l.quantity) / 1000} className={inputClass} /></Field>}
        {cp && <Field label="Condition"><Select name="condition" defaultValue="Good">{Object.keys(Condition).map((k) => <option key={k} value={k}>{humanize(k.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase())}</option>)}</Select></Field>}
        {cp && <Field label="Location (optional)"><input name="location" className={inputClass} placeholder="Kigali bonded warehouse, bay 4" /></Field>}
        {(act.kind === "handover" || act.kind === "assign") && <Field label={act.kind === "handover" ? "Next custodian's wallet" : "Customs agent's wallet"}><input name="to" required placeholder="0x…" className={inputClass} /></Field>}
        {act.kind === "tag" && <Field label="Tag code"><input name="tag" required className={inputClass} placeholder="ITSCI 004512" /></Field>}
        {reasoned && <Field label="Reason"><textarea name="reason" rows={3} required className={`${inputClass} h-auto py-3`} /></Field>}
        {reasoned && <FilePicker value={files} onChange={setFiles} docType="Customs evidence" label="Evidence (optional)" />}
        {(cp || act.kind === "handover") && <Field label="Note (optional)"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} /></Field>}
        {(cp || act.kind === "handover") && <FilePicker value={files} onChange={setFiles} docType="Custody evidence" label="Weighbridge ticket, photos, documents (optional)" />}
      </form>
    </Modal>
  );
}
