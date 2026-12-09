"use client";

// Listing a lot for sale on the Marketplace, and claiming a buyer's request.
// Both move the lot into escrow, so the lot's passport must first approve the
// EscrowManager (one extra signature the first time).

import { useState } from "react";
import { CancelButton, Empty, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, useMe, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, PriceModel, USDC, daysFromNow, short32, usd6 } from "@/lib/chain/contracts";
import { fmtGrams, fmtUsd6, humanize, useSubgraph } from "@/lib/subgraph";
import { zeroHash, type Address } from "viem";

export type SellableLot = { id: string; mineralName: string | null; quantity: string; status: string; escrowLocked: boolean; frozen: boolean; listings: { id: string }[] };
/** Query for a company's lots with their live listings; variables { org }. */
export const SELLABLE_LOTS_QUERY = `query($org: String!) { lots(first: 300, where: { owner_: { organization: $org } }, orderBy: registeredAt, orderDirection: desc) {
  id mineralName quantity status escrowLocked frozen listings(where: { status: "ACTIVE" }) { id }
} }`;
/** A lot that can be listed: not in escrow, not frozen, not already listed. */
export const listable = (l: SellableLot) => !l.escrowLocked && !l.frozen && l.listings.length === 0;

/** Approves the EscrowManager on the lot's passport if it isn't already. */
export function useEscrowApproval() {
  const { send, read } = useChain();
  return async (tokenId: bigint) => {
    const approved = await read<Address>({ ...C.passport, functionName: "getApproved", args: [tokenId] });
    if (approved.toLowerCase() !== C.escrow.address.toLowerCase()) await send("Approve escrow", { ...C.passport, functionName: "approve", args: [C.escrow.address, tokenId] });
  };
}

/** Modal that lists one of the company's lots for sale in USDC. */
export function ListLotModal({ lotId, onClose }: { lotId?: string; onClose: () => void }) {
  const me = useMe();
  const { send, busy, isConnected } = useChain();
  const anchor = useAnchor();
  const approve = useEscrowApproval();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const { data } = useSubgraph<{ lots: SellableLot[] }>(["sellable-lots", me.orgId], SELLABLE_LOTS_QUERY, { org: me.orgId ?? "" }, { enabled: Boolean(me.orgId) });
  const lots = (data?.lots ?? []).filter(listable);

  return (
    <Modal title="List a lot for sale" subtitle="Buyers pay in USDC into escrow; you are paid when they confirm delivery. The first time, your wallet also approves escrow on the lot." onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="list-form">{busy ? "Waiting for wallet…" : "Sign & list"}</SubmitButton></>}>
      {!isConnected ? <Empty>Connect your wallet first.</Empty> : !data ? <p className="text-sm text-ink/60">Reading your lots…</p> : lots.length === 0 ? <Empty>No lot can be listed: lots in escrow, frozen or already listed are left out.</Empty> : (
        <form
          id="list-form"
          className="grid grid-cols-2 gap-4"
          onSubmit={(e) => {
            const v = formValues(e);
            void (async () => {
              const tokenId = BigInt(v.lot);
              const termsHash = files.length || v.terms ? await anchor("LISTING_TERMS", { files, data: { terms: v.terms }, visibility: "PUBLIC" }) : zeroHash;
              await approve(tokenId);
              await send("Create listing", {
                ...C.market,
                functionName: "createListing",
                args: [{ tokenId, paymentToken: USDC.address, priceCurrency: short32("USD"), priceModel: Number(v.model), price: usd6(v.price), deliveryWindow: Number(v.delivery) * 86_400, expiresAt: daysFromNow(Number(v.expiry)), termsHash }],
              });
            })().then(onClose).catch(() => {});
          }}
        >
          <Field label="Lot" className="col-span-2"><Select name="lot" required defaultValue={lots.some((l) => l.id === lotId) ? lotId : lots[0].id}>{lots.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {humanize(l.mineralName)} · {fmtGrams(l.quantity)}</option>)}</Select></Field>
          <Field label="Price model"><Select name="model" defaultValue={String(PriceModel.PerKilogram)}><option value={String(PriceModel.PerKilogram)}>Per kilogram</option><option value={String(PriceModel.FixedTotal)}>Fixed total</option></Select></Field>
          <Field label="Price (USD)"><input name="price" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
          <Field label="Delivery within (days)"><input name="delivery" type="number" min={1} max={180} required defaultValue={14} className={inputClass} /></Field>
          <Field label="Listing open for (days)"><input name="expiry" type="number" min={1} max={365} required defaultValue={30} className={inputClass} /></Field>
          <Field label="Terms (public, optional)" className="col-span-2"><textarea name="terms" rows={3} className={`${inputClass} h-auto py-3`} placeholder="Incoterms, packaging, sampling" /></Field>
          <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Sale terms" label="Terms documents (optional)" /></div>
        </form>
      )}
    </Modal>
  );
}

/** A buyer's open request on the Marketplace. */
export type BuyRequestRow = { id: string; buyer: { id: string }; mineralName: string; minQuantity: string; maxQuantity: string; maxPricePerKg: string; minGradeBps: number; expiresAt: string; status: string };

/** Modal that fills a buy request with one of the company's lots. */
export function ClaimModal({ request, lots, busy, onClose, onSubmit }: { request: BuyRequestRow; lots: SellableLot[]; busy: boolean; onClose: () => void; onSubmit: (lotId: string, pricePerKg: bigint) => Promise<void> }) {
  return (
    <Modal title={`Fill request #${request.id}`} subtitle={`${humanize(request.mineralName)}, ${fmtGrams(request.minQuantity)} to ${fmtGrams(request.maxQuantity)}, at most ${fmtUsd6(request.maxPricePerKg)} per kg. A bigger lot is split automatically. The buyer's deposit is already in escrow.`} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="claim-form">{busy ? "Waiting for wallet…" : "Sign & fill"}</SubmitButton></>}>
      <form id="claim-form" className="grid gap-4" onSubmit={(e) => {
        const v = formValues(e);
        const price = usd6(v.price);
        if (price > BigInt(request.maxPricePerKg)) return toast("That is above the buyer's maximum price", "error");
        void onSubmit(v.lot, price).catch(() => {});
      }}>
        <Field label="Your lot"><Select name="lot" required defaultValue={lots[0]?.id}>{lots.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {fmtGrams(l.quantity)}</option>)}</Select></Field>
        <Field label="Price per kg (USD)"><input name="price" type="number" min="0.01" step="0.01" required defaultValue={Number(request.maxPricePerKg) / 1e6} className={inputClass} /></Field>
      </form>
    </Modal>
  );
}
