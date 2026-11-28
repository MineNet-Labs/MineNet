"use client";

import { useState } from "react";
import { CancelButton, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { fmtInputDate } from "@/lib/domain";
import { useStore } from "@/lib/store";
import {
  CONTRACT_TYPES,
  INCOTERMS,
  MINERAL_PRODUCTS,
  PAY_TERMS,
  counterOffer,
  createContract,
  createRequest,
  recordDelivery,
  recordPayment,
  roomOnLot,
  saveListing,
  sendOffer,
  usd,
  type Listing,
  type Offer,
  type Order,
  type Payment,
} from "@/lib/trade";

type Close = { onClose: () => void };
const footer = (form: string, label: string, onClose: () => void) => (
  <>
    <CancelButton onClick={onClose} />
    <SubmitButton form={form}>{label}</SubmitButton>
  </>
);
/** yyyy-mm-dd for date inputs, n days from today. */
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const toInput = (d: string) => {
  const t = Date.parse(d);
  return Number.isNaN(t) ? "" : new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/* ---------------------------------------------------------------- listing */

export function ListingModal({ onClose, listing }: Close & { listing?: Listing }) {
  const s = useStore((x) => x);
  const [lotId, setLotId] = useState(listing?.lotId ?? s.tradeLots.find((l) => roomOnLot(s, l.id) > 0)?.id ?? "");
  const [err, setErr] = useState("");
  const room = lotId ? roomOnLot(s, lotId, listing?.id) : 0;
  const lot = s.tradeLots.find((l) => l.id === lotId);
  const submit = (publish: boolean) => (e: React.FormEvent<HTMLFormElement>) => {
    const v = formValues(e);
    const r = saveListing({ id: listing?.id, lotId, listedKg: Number(v.qty), priceKg: Number(v.price), validity: fmtInputDate(v.validity), publish });
    if ("error" in r) return setErr(r.error!);
    toast(listing ? `Listing ${r.id} updated` : publish ? `Listing ${r.id} published` : `Draft ${r.id} saved`);
    onClose();
  };
  const [publish, setPublish] = useState(true);
  return (
    <Modal
      title={listing ? `Edit ${listing.id}` : "Create listing"}
      subtitle="Source identity, origin and inspection attributes are linked read-only from the lot."
      onClose={onClose}
      footer={
        <>
          <CancelButton onClick={onClose} />
          {!listing && <button type="submit" form="listing-form" onClick={() => setPublish(false)} className="rounded-full border border-gray-200 px-5 py-3 text-[15px]">Save draft</button>}
          <button type="submit" form="listing-form" onClick={() => setPublish(true)} className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white">{listing ? "Save changes" : "Publish"}</button>
        </>
      }
    >
      <form id="listing-form" className="grid grid-cols-2 gap-4" onSubmit={(e) => submit(publish)(e)}>
        <Field label="Eligible lot" className="col-span-2">
          <Select name="lot" value={lotId} onChange={(e) => (setLotId(e.target.value), setErr(""))} disabled={!!listing}>
            {s.tradeLots.map((l) => <option key={l.id} value={l.id} disabled={!listing && roomOnLot(s, l.id) === 0}>{`${l.id} · ${l.product} · ${roomOnLot(s, l.id, listing?.id)} kg free`}</option>)}
          </Select>
        </Field>
        {lot && <p className="col-span-2 -mt-1 rounded-xl bg-page px-4 py-3 text-sm text-ink/70">Linked read-only: {lot.product} · origin {lot.origin} · assay {lot.assay} · eligible {lot.eligibleKg} kg</p>}
        <Field label="Quantity to list (kg)" hint={`Up to ${room} kg: offered + reserved + sold stay within eligible inventory.`}>
          <input name="qty" type="number" min={1} max={room} required defaultValue={listing?.listedKg ?? room} className={inputClass} />
        </Field>
        <Field label="Asking price (USD / kg)">
          <input name="price" type="number" min={1} step="0.01" required defaultValue={listing?.priceKg ?? ""} className={inputClass} />
        </Field>
        <Field label="Valid until" className="col-span-2">
          <input name="validity" type="date" required min={inDays(1)} defaultValue={listing?.validity ? toInput(listing.validity) : inDays(30)} className={inputClass} />
        </Field>
        {err && <p className="col-span-2 text-sm text-danger">{err}</p>}
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------- request */

export function RequestModal({ onClose }: Close) {
  const [mineral, setMineral] = useState("Gold");
  return (
    <Modal title="Create buyer request" subtitle="Verified sellers with matching eligible supply can send offers." onClose={onClose} footer={footer("req-form", "Publish request", onClose)}>
      <form
        id="req-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const min = Number(v.min), max = Number(v.max);
          if (max < min) return toast("The maximum price must be at least the minimum", "error");
          const req = ["linked official assay", v.partial === "on" ? "partial supply allowed" : "full lot only", v.payment];
          const id = createRequest({ mineral, product: MINERAL_PRODUCTS[mineral], qtyKg: Number(v.qty), minKg: min, maxKg: max, city: v.city, deadline: fmtInputDate(v.deadline), requirements: req });
          toast(`Request ${id} published`);
          onClose();
        }}
      >
        <Field label="Mineral">
          <Select name="mineral" value={mineral} onChange={(e) => setMineral(e.target.value)}>{Object.keys(MINERAL_PRODUCTS).map((m) => <option key={m}>{m}</option>)}</Select>
        </Field>
        <Field label="Quantity (kg)"><input name="qty" type="number" min={1} required className={inputClass} /></Field>
        <Field label="Target price from (USD / kg)"><input name="min" type="number" min={1} step="0.01" required className={inputClass} /></Field>
        <Field label="Target price to (USD / kg)"><input name="max" type="number" min={1} step="0.01" required className={inputClass} /></Field>
        <Field label="Delivery city"><Select name="city" defaultValue="Kigali">{["Kigali", "Rubavu", "Musanze", "Huye", "Rusizi"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Deadline"><input name="deadline" type="date" required min={inDays(1)} defaultValue={inDays(21)} className={inputClass} /></Field>
        <Field label="Payment method"><Select name="payment" defaultValue="bank transfer">{["bank transfer", "letter of credit", "escrow"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <label className="mt-8 flex items-center gap-2 text-sm"><input type="checkbox" name="partial" defaultChecked className="size-4 accent-[#1F5B3A]" /> Partial supply allowed</label>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ offer */

export function OfferModal({ onClose, to, mineral, qtyKg, priceKg, requestId, listingId, onSent }: Close & { to: string; mineral: string; qtyKg: number; priceKg: number; requestId?: string; listingId?: string; onSent?: (id: string) => void }) {
  const [qty, setQty] = useState(qtyKg);
  const [price, setPrice] = useState(priceKg);
  return (
    <Modal title={`Offer to ${to}`} subtitle={`${MINERAL_PRODUCTS[mineral] ?? mineral}${requestId ? ` · request ${requestId}` : ""}${listingId ? ` · listing ${listingId}` : ""}`} onClose={onClose} footer={footer("offer-form", "Send offer", onClose)}>
      <form
        id="offer-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const id = sendOffer({ counterparty: to, mineral, qtyKg: qty, priceKg: price, expires: fmtInputDate(v.expires), requestId, listingId, note: v.note || undefined });
          toast(`Offer ${id} sent to ${to}`);
          onSent?.(id);
          onClose();
        }}
      >
        <Field label="Quantity (kg)"><input type="number" min={1} max={qtyKg} required value={qty} onChange={(e) => setQty(Number(e.target.value))} className={inputClass} /></Field>
        <Field label="Price (USD / kg)"><input type="number" min={1} step="0.01" required value={price} onChange={(e) => setPrice(Number(e.target.value))} className={inputClass} /></Field>
        <Field label="Offer expires"><input name="expires" type="date" required min={inDays(1)} defaultValue={inDays(3)} className={inputClass} /></Field>
        <div className="space-y-2"><span className="text-label">Total</span><p className="flex h-11 items-center rounded-xl bg-page px-4 text-[15px] font-semibold">{usd(qty * price)}</p></div>
        <Field label="Message (optional)" className="col-span-2"><input name="note" className={inputClass} placeholder="e.g. Delivery within 10 days of signature" /></Field>
      </form>
    </Modal>
  );
}

export function CounterModal({ offer, onClose }: Close & { offer: Offer }) {
  return (
    <Modal title={`Counter ${offer.id}`} subtitle={`Version ${offer.versions.length + 1}. Submitted terms never change; each counter is a new revision.`} onClose={onClose} footer={footer("counter-form", "Send counteroffer", onClose)}>
      <form
        id="counter-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          counterOffer(offer, Number(v.price), Number(v.qty), v.note);
          toast(`Version ${offer.versions.length + 1} sent to ${offer.counterparty}`);
          onClose();
        }}
      >
        <Field label="Quantity (kg)"><input name="qty" type="number" min={1} required defaultValue={offer.qtyKg} className={inputClass} /></Field>
        <Field label="Price (USD / kg)"><input name="price" type="number" min={1} step="0.01" required defaultValue={offer.priceKg} className={inputClass} /></Field>
        <Field label="Message" className="col-span-2"><input name="note" required className={inputClass} placeholder="What changed and why" /></Field>
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- contract */

export function ContractModal({ onClose, onCreated }: Close & { onCreated?: (id: string) => void }) {
  const partners = useStore((s) => s.partners);
  return (
    <Modal title="Create contract" subtitle="Starts as a private draft. Share it for review, then send it for signature." onClose={onClose} footer={footer("contract-form", "Create draft", onClose)}>
      <form
        id="contract-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const id = createContract({ type: v.type, counterparty: v.party, mineral: v.mineral, qtyKg: Number(v.qty), priceKg: Number(v.price), termEnds: fmtInputDate(v.term), payment: v.payment, incoterm: v.incoterm });
          toast(`Contract draft ${id} created`);
          onCreated?.(id);
          onClose();
        }}
      >
        <Field label="Type"><Select name="type" defaultValue="Spot purchase">{CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Counterparty"><Select name="party" required defaultValue="">{partners.filter((p) => p.kind !== "Seller").map((p) => <option key={p.id}>{p.name}</option>)}</Select></Field>
        <Field label="Mineral"><Select name="mineral" defaultValue="Gold">{Object.keys(MINERAL_PRODUCTS).map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Quantity (kg)"><input name="qty" type="number" min={1} required className={inputClass} /></Field>
        <Field label="Price (USD / kg)"><input name="price" type="number" min={1} step="0.01" required className={inputClass} /></Field>
        <Field label="Term ends"><input name="term" type="date" required min={inDays(1)} defaultValue={inDays(60)} className={inputClass} /></Field>
        <Field label="Payment terms"><Select name="payment" defaultValue={PAY_TERMS[0]}>{PAY_TERMS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Delivery (Incoterm)"><Select name="incoterm" defaultValue={INCOTERMS[1]}>{INCOTERMS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ order */

export function DeliveryModal({ order, onClose }: Close & { order: Order }) {
  const left = order.qtyKg - order.fulfilledKg;
  return (
    <Modal title={`Record delivery on ${order.id}`} subtitle={`${left} kg of ${order.qtyKg} kg still to deliver to ${order.buyer}.`} onClose={onClose} footer={footer("delivery-form", "Record dispatch", onClose)}>
      <form
        id="delivery-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          recordDelivery(order, Number(v.kg), v.ref);
          toast(`${v.kg} kg dispatched on ${order.id}`);
          onClose();
        }}
      >
        <Field label="Quantity (kg)"><input name="kg" type="number" min={1} max={left} required defaultValue={left} className={inputClass} /></Field>
        <Field label="Delivery note"><input name="ref" required defaultValue={`DN-${order.id.slice(-3)}${order.deliveries.length + 1}`} className={inputClass} /></Field>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------- payment */

export function PaymentModal({ onClose, payment }: Close & { payment?: Payment }) {
  const all = useStore((s) => s.payments);
  const open = all.filter((p) => p.state !== "Reconciled" && p.amountUsd > p.paidUsd);
  const [id, setId] = useState(payment?.id ?? open[0]?.id ?? "");
  const p = all.find((x) => x.id === id);
  const due = p ? p.amountUsd - p.paidUsd : 0;
  return (
    <Modal title="Record payment" subtitle="A manual entry is not proof of payment: it stays unconfirmed until reconciled against the bank statement." onClose={onClose} footer={footer("pay-form", "Record payment", onClose)}>
      <form
        id="pay-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          if (!p) return;
          recordPayment(p, Number(v.amount), v.method, v.reference);
          toast(`Payment recorded on ${p.id}: awaiting reconciliation`);
          onClose();
        }}
      >
        <Field label="Obligation" className="col-span-2">
          <Select name="id" value={id} onChange={(e) => setId(e.target.value)}>
            {open.map((x) => <option key={x.id} value={x.id}>{`${x.id} · ${x.milestone} · ${x.payer} · ${usd(x.amountUsd - x.paidUsd)} due`}</option>)}
          </Select>
        </Field>
        <Field label="Amount (USD)"><input key={id} name="amount" type="number" min={1} max={due} required defaultValue={due} className={inputClass} /></Field>
        <Field label="Method"><Select name="method" defaultValue="Bank transfer">{["Bank transfer", "Letter of credit", "Escrow release", "Mobile money"].map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Bank / transaction reference" className="col-span-2"><input name="reference" required className={inputClass} placeholder="e.g. BK-TRX-55210" /></Field>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------ text prompt */

/** One-field prompt for reasons, resolutions and amounts. */
export function PromptModal({ title, subtitle, label, submit, type = "text", initial = "", onSubmit, onClose, danger }: Close & { title: string; subtitle?: string; label: string; submit: string; type?: "text" | "number"; initial?: string; onSubmit: (v: string) => void; danger?: boolean }) {
  return (
    <Modal
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <>
          <CancelButton onClick={onClose} />
          <button type="submit" form="prompt-form" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${danger ? "bg-danger" : "bg-[#1F5B3A]"}`}>{submit}</button>
        </>
      }
    >
      <form
        id="prompt-form"
        onSubmit={(e) => {
          const v = formValues(e);
          onSubmit(v.value.trim());
          onClose();
        }}
      >
        <Field label={label}><input name="value" type={type} min={type === "number" ? 1 : undefined} required defaultValue={initial} className={inputClass} autoFocus /></Field>
      </form>
    </Modal>
  );
}
