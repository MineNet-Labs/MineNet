"use client";

// Signing a private sale offer (EIP-712) and showing the link to send to the
// other company. The buyer pre-approves USDC so the seller can accept at once.

import { useState } from "react";
import { IconCopy } from "@tabler/icons-react";
import { CancelButton, Empty, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { useMe } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, USDC, daysFromNow, usd6 } from "@/lib/chain/contracts";
import { offerLink, randomNonce, saveOffer, useSignOffer, type SignedOffer } from "@/lib/chain/offers";
import { fmtGrams, humanize, useSubgraph } from "@/lib/subgraph";
import { isAddress, zeroHash, type Address } from "viem";

/**
 * Buyer side: offer a price for someone else's lot. Seller side: offer one of
 * your lots to a named buyer. Either way the wallet signs and you get a link.
 */
export function MakeOfferModal({ side, lotId, onClose }: { side: "buyer" | "seller"; lotId?: string; onClose: () => void }) {
  const me = useMe();
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const sign = useSignOffer();
  const [signed, setSigned] = useState<SignedOffer | null>(null);
  const [signing, setSigning] = useState(false);
  const { data } = useSubgraph<{ lots: { id: string; mineralName: string | null; quantity: string }[] }>(
    ["offer-lots", me.orgId],
    `query($org: String!) { lots(first: 300, where: { owner_: { organization: $org }, escrowLocked: false, frozen: false }) { id mineralName quantity } }`,
    { org: me.orgId ?? "" },
    { enabled: side === "seller" && Boolean(me.orgId) },
  );

  if (signed) return <OfferLinkModal signed={signed} onClose={onClose} />;
  const lots = data?.lots ?? [];
  return (
    <Modal
      title={side === "buyer" ? "Make an offer" : "Offer a lot to a buyer"}
      subtitle={side === "buyer" ? "Your wallet approves the USDC, then signs the offer. Send the link to the seller: when they accept, the price moves into escrow." : "Your wallet signs the offer. Send the link to the buyer: when they accept, they pay into escrow and the lot is locked for them."}
      onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="offer-form">{busy || signing ? "Waiting for wallet…" : "Sign offer"}</SubmitButton></>}
    >
      {side === "seller" && data && !lots.length ? <Empty>No free lot to offer.</Empty> : (
        <form id="offer-form" className="grid grid-cols-2 gap-4" onSubmit={(e) => {
          const v = formValues(e);
          if (!me.address) return;
          if (side === "seller" && !isAddress(v.buyer)) return toast("Enter the buyer's wallet address", "error");
          void (async () => {
            const tokenId = BigInt(side === "buyer" ? v.lot.replace(/^#/, "") : v.lot);
            const owner = await read<Address>({ ...C.passport, functionName: "ownerOf", args: [tokenId] });
            const amount = usd6(v.amount);
            const termsHash = v.terms ? await anchor("OFFER_TERMS", { data: { terms: v.terms, lot: String(tokenId) } }) : zeroHash;
            const offer = { tokenId, seller: side === "buyer" ? owner : (me.address as Address), buyer: side === "buyer" ? (me.address as Address) : (v.buyer as Address), paymentToken: USDC.address, amount, deliveryWindow: Number(v.delivery) * 86_400, deadline: daysFromNow(Number(v.valid)), nonce: randomNonce(), termsHash };
            if (offer.seller.toLowerCase() === offer.buyer.toLowerCase()) return void toast("You can't make an offer to yourself", "error");
            if (side === "buyer") {
              const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [me.address, C.market.address] });
              if (allowance < amount) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.market.address, amount] });
            }
            setSigning(true);
            const s = await sign(offer, me.address as Address).finally(() => setSigning(false));
            saveOffer(s);
            toast("Offer signed. Send the link to the other company.", "success");
            setSigned(s);
          })().catch((err) => { if (err instanceof Error && /reject|denied/i.test(err.message)) toast("Signature cancelled", "error"); });
        }}>
          {side === "buyer"
            ? <Field label="Lot number" className="col-span-2"><input name="lot" required defaultValue={lotId} placeholder="e.g. 12" className={inputClass} /></Field>
            : <>
                <Field label="Lot" className="col-span-2"><Select name="lot" required defaultValue={lots.some((l) => l.id === lotId) ? lotId : lots[0]?.id}>{lots.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {humanize(l.mineralName)} · {fmtGrams(l.quantity)}</option>)}</Select></Field>
                <Field label="Buyer's wallet" className="col-span-2"><input name="buyer" required placeholder="0x…" className={inputClass} /></Field>
              </>}
          <Field label="Total price (USD)"><input name="amount" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
          <Field label="Delivery within (days)"><input name="delivery" type="number" min={1} max={180} required defaultValue={14} className={inputClass} /></Field>
          <Field label="Offer valid for (days)"><input name="valid" type="number" min={1} max={60} required defaultValue={7} className={inputClass} /></Field>
          <Field label="Terms (optional)" className="col-span-2"><textarea name="terms" rows={2} className={`${inputClass} h-auto py-3`} placeholder="Incoterms, sampling, packaging" /></Field>
        </form>
      )}
    </Modal>
  );
}

/** The signed offer's link, ready to copy. */
export function OfferLinkModal({ signed, onClose }: { signed: SignedOffer; onClose: () => void }) {
  const link = offerLink(signed);
  return (
    <Modal title="Offer signed" subtitle="Send this link to the other company (email, chat). It carries the terms and your signature; nothing else is stored." onClose={onClose} footer={<CancelButton onClick={onClose} />}>
      <div className="grid gap-3">
        <textarea readOnly value={link} rows={4} className={`${inputClass} h-auto py-3 font-mono text-xs`} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" onClick={() => void navigator.clipboard.writeText(link).then(() => toast("Link copied", "success"))} className="inline-flex w-fit items-center gap-2 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-semibold text-white"><IconCopy className="size-4" /> Copy link</button>
      </div>
    </Modal>
  );
}
