"use client";

// Every step of an escrow order (EscrowManager), for whichever side the
// connected wallet is on. Buttons only appear when the step applies; the
// contract still decides (a call that would revert stops before the wallet).

import { useState } from "react";
import { CancelButton, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C } from "@/lib/chain/contracts";
import { zeroHash, isAddress, type Address } from "viem";

export type ChainOrder = {
  id: string; lot: { id: string; mineralName: string | null; quantity: string }; buyer: { id: string }; seller: { id: string }; amount: string; usdValue: string;
  deliveryDeadline: string; status: string; source: string | null; deliveredAt: string | null; sellerAmount: string | null; fee: string | null; refunded: string | null;
  disputeClaimHash: string | null; disputeEvidenceDeadline: string | null; disputeVerdict: number | null; returnDeadline: string | null; titlePending: boolean; evidenceCount: number; createdAt: string;
};
export const ORDER_FIELDS = `id lot { id mineralName quantity } buyer { id } seller { id } amount usdValue deliveryDeadline status source deliveredAt sellerAmount fee refunded
  disputeClaimHash disputeEvidenceDeadline disputeVerdict returnDeadline titlePending evidenceCount createdAt`;
export const orderTone: Record<string, BadgeTone> = { ACTIVE: "info", DISPUTED: "danger", AWAITING_RETURN: "pending", SETTLED: "success", RESOLVED: "success", REFUNDED: "neutral" };
export const OrderStatus = ({ o }: { o: ChainOrder }) => <StatusBadge tone={orderTone[o.status] ?? "neutral"}>{o.status === "ACTIVE" ? (o.deliveredAt ? "Delivered" : "Awaiting delivery") : o.status === "AWAITING_RETURN" ? "Awaiting return" : o.status.charAt(0) + o.status.slice(1).toLowerCase()}</StatusBadge>;

type Ask = { title: string; note: string; label: string; files?: boolean; address?: boolean; run: (hash: `0x${string}`, address?: Address) => Promise<unknown> };

/** The buttons for one order, for the connected wallet's side. */
export function OrderActions({ o, onDone }: { o: ChainOrder; onDone?: () => void }) {
  const { address, send, busy } = useChain();
  const anchor = useAnchor();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const me = address?.toLowerCase();
  const buyer = me === o.buyer.id.toLowerCase();
  const seller = me === o.seller.id.toLowerCase();
  const id = BigInt(o.id);
  const go = (label: string, functionName: string, args: unknown[] = [id]) => void send(label, { ...C.escrow, functionName, args } as Parameters<typeof send>[1]).then(() => onDone?.()).catch(() => {});
  const pastDeadline = now > Number(o.deliveryDeadline);
  const evidenceOver = o.disputeEvidenceDeadline ? now > Number(o.disputeEvidenceDeadline) : false;

  const buttons: { label: string; run: () => void; muted?: boolean }[] = [];
  if (o.status === "ACTIVE") {
    if (!o.deliveredAt) buttons.push({ label: "Record delivery", run: () => go("Record delivery", "confirmDelivery") });
    if (buyer && o.deliveredAt) buttons.push({ label: "Release payment", run: () => go("Release payment", "releaseFunds") });
    if (buyer) buttons.push({ label: "Open a dispute", muted: true, run: () => setAsk({ title: `Dispute order #${o.id}`, note: "Describe the problem and attach evidence. The seller can answer during the evidence period; then anyone can have the contract judge it.", label: "Open dispute", files: true, run: (h) => send("Open dispute", { ...C.escrow, functionName: "openDispute", args: [id, h] }) }) });
    if (buyer && pastDeadline && !o.deliveredAt) buttons.push({ label: "Cancel: not delivered", muted: true, run: () => go("Cancel for non-delivery", "cancelForNonDelivery") });
    if (o.deliveredAt) buttons.push({ label: "Settle", muted: true, run: () => go("Settle order", "settle") });
  }
  if (o.status === "DISPUTED") {
    if (buyer || seller) buttons.push({ label: "Add evidence", run: () => setAsk({ title: `Evidence · order #${o.id}`, note: "Documents, photos or reports supporting your side. Pinned to IPFS; the fingerprint goes on-chain.", label: "Submit evidence", files: true, run: (h) => send("Submit evidence", { ...C.escrow, functionName: "submitEvidence", args: [id, false, 0, h] }) }) });
    if (seller) buttons.push({ label: "Contest the claim", muted: true, run: () => setAsk({ title: `Answer dispute · order #${o.id}`, note: "Your response, stored on IPFS.", label: "Respond to dispute", run: (h) => send("Respond to dispute", { ...C.escrow, functionName: "respondToDispute", args: [id, h] }) }) });
    if (buyer) buttons.push({ label: "Withdraw dispute", muted: true, run: () => go("Withdraw dispute", "withdrawDispute") });
    if (evidenceOver) buttons.push({ label: "Get the verdict", run: () => go("Resolve dispute", "resolveDispute") });
  }
  if (o.status === "AWAITING_RETURN") {
    if (seller) buttons.push({ label: "Name return custodian", run: () => setAsk({ title: `Return address · order #${o.id}`, note: "The custodian (e.g. your warehouse) the buyer must hand the goods back to.", label: "Set return address", address: true, run: (_h, a) => send("Set return address", { ...C.escrow, functionName: "setReturnAddress", args: [id, a!] }) }) });
    buttons.push({ label: "Complete return", muted: true, run: () => go("Complete return", "completeReturn") });
    if (o.returnDeadline && now > Number(o.returnDeadline)) buttons.push({ label: "Close: goods not returned", muted: true, run: () => go("Claim unreturned", "claimUnreturned") });
  }
  if (o.titlePending) buttons.push({ label: "Finalize title", run: () => go("Finalize title", "finalizeTitle") });

  return (
    <>
      <span className="flex flex-wrap justify-end gap-2">
        {buttons.map((b) => <button key={b.label} disabled={!!busy} onClick={b.run} className={b.muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{b.label}</button>)}
      </span>
      {ask && (
        <Modal title={ask.title} subtitle={ask.note} onClose={() => setAsk(null)} footer={<><CancelButton onClick={() => setAsk(null)} /><SubmitButton form="order-ask">{busy ? "Waiting for wallet…" : ask.label}</SubmitButton></>}>
          <form id="order-ask" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            if (ask.address && !isAddress(v.address)) return toast("Enter the custodian's wallet", "error");
            if (ask.files && !files.length && !v.text) return toast("Describe it or attach a file", "error");
            void (async () => {
              const hash = ask.address ? zeroHash : await anchor("ORDER_DISPUTE", { files, data: { order: o.id, text: v.text } });
              await ask.run(hash, v.address as Address);
            })().then(() => (setAsk(null), setFiles([]), onDone?.())).catch(() => {});
          }}>
            {ask.address ? <Field label="Custodian wallet"><input name="address" required placeholder="0x…" className={inputClass} /></Field>
              : <Field label="Statement"><textarea name="text" rows={4} className={`${inputClass} h-auto py-3`} /></Field>}
            {ask.files && <FilePicker value={files} onChange={setFiles} docType="Dispute evidence" label="Evidence files" />}
          </form>
        </Modal>
      )}
    </>
  );
}
