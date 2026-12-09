"use client";

import { useState } from "react";
import { IconFileCertificate, IconPlus, IconSignature, IconWallet } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PrimaryButton, StatCard, StatusBadge, SubmitButton, formValues, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { EvidenceFiles, FilePicker, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { C, MINERALS, USDC, daysFromNow, id, kgToGrams, usd6 } from "@/lib/chain/contracts";
import { fmtGrams, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { isAddress, zeroAddress, zeroHash, type Address } from "viem";
import { useReadContract } from "wagmi";


type Delivery = { id: string; index: string; status: string; deliveredQty: string | null; goodsFunded: string | null; goodsPaid: string | null };
type Agreement = {
  id: string; proposerOrg: { id: string }; counterpartyOrg: { id: string }; proposer: { id: string }; seller: string; mineralName: string;
  quantityPerDelivery: string; quantityToleranceBps: number; minGradeBps: number; pricePerKg: string; totalDeliveries: number; deliveryInterval: string;
  termsHash: string; version: number; proposerSigned: boolean; counterpartySigned: boolean; transporter: string | null; status: string;
  firstDueAt: string | null; terminationRequested: boolean; terminationRequestedBy: string | null; accepted: number; missed: number; gramsDelivered: string;
  deliveries: Delivery[]; createdAt: string;
};
type FreeLot = { id: string; mineralName: string | null; quantity: string };

const FIELDS = `id proposerOrg { id } counterpartyOrg { id } proposer { id } seller mineralName quantityPerDelivery quantityToleranceBps minGradeBps pricePerKg totalDeliveries deliveryInterval
  termsHash version proposerSigned counterpartySigned transporter status firstDueAt terminationRequested terminationRequestedBy accepted missed gramsDelivered
  deliveries(first: 400, orderBy: index) { id index status deliveredQty goodsFunded goodsPaid } createdAt`;
const QUERY = `query($org: String!) {
  asProposer: supplyAgreements(first: 200, where: { proposerOrg: $org }, orderBy: createdAt, orderDirection: desc) { ${FIELDS} }
  asCounterparty: supplyAgreements(first: 200, where: { counterpartyOrg: $org }, orderBy: createdAt, orderDirection: desc) { ${FIELDS} }
  lots(first: 300, where: { owner_: { organization: $org }, escrowLocked: false, frozen: false }) { id mineralName quantity }
}`;
const tone: Record<string, BadgeTone> = { PROPOSED: "pending", ACTIVE: "success", COMPLETED: "info" };
const DAY = 86_400;

/** Supply agreements (B2B) for any company, buyer or seller side. */
export function SupplyAgreements({ org, me }: { org: string; me?: Address }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [tab, setTab] = useState("open");
  const [proposing, setProposing] = useState(false);
  const [dispatching, setDispatching] = useState<{ a: Agreement; index: number } | null>(null);
  const { data, refetch } = useSubgraph<{ asProposer: Agreement[]; asCounterparty: Agreement[]; lots: FreeLot[] }>(["supply-agreements", org], QUERY, { org }, { refetchMs: 20_000 });
  const claimable = useReadContract({ ...C.b2b, functionName: "claimable", args: [USDC.address, me ?? zeroAddress], query: { enabled: Boolean(me) } });
  const all = [...(data?.asProposer ?? []), ...(data?.asCounterparty ?? [])].sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
  const groups: Record<string, (a: Agreement) => boolean> = { open: (a) => a.status === "PROPOSED" || a.status === "ACTIVE", closed: (a) => a.status !== "PROPOSED" && a.status !== "ACTIVE" };
  const owed = (claimable.data as bigint | undefined) ?? BigInt(0);
  const done = () => void refetch();
  /** Buyer: escrow one delivery's price plus transport fee (approves USDC to B2B first when needed). */
  const fund = async (a: Agreement, index: number) => {
    const [goods, fee] = await read<[bigint, bigint]>({ ...C.b2b, functionName: "amountDue", args: [BigInt(a.id), BigInt(index)] });
    const due = goods + fee;
    if (me) {
      const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [me, C.b2b.address] });
      if (allowance < due) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.b2b.address, due] });
    }
    await send(`Fund delivery ${index + 1}`, { ...C.b2b, functionName: "fundDelivery", args: [BigInt(a.id), BigInt(index)] });
    done();
  };
  const rejectDelivery = (a: Agreement, index: number) => setAsking({ title: `Reject delivery ${index + 1} · agreement #${a.id}`, note: "Rejecting opens a dispute on this delivery. Say what is wrong.", label: "Reject delivery", run: (h) => send("Reject delivery", { ...C.b2b, functionName: "rejectDelivery", args: [BigInt(a.id), BigInt(index), h] }) });

  const sideOf = (a: Agreement) => (a.proposerOrg.id === org ? "PROPOSER" : "COUNTERPARTY");
  const [asking, setAsking] = useState<{ title: string; note: string; label: string; run: (reasonHash: `0x${string}`) => Promise<unknown> } | null>(null);
  const decline = (a: Agreement) => setAsking({ title: sideOf(a) === "PROPOSER" ? `Withdraw proposal #${a.id}` : `Decline agreement #${a.id}`, note: "The proposal closes for good.", label: "Decline agreement", run: (h) => send("Decline agreement", { ...C.b2b, functionName: "decline", args: [BigInt(a.id), h] }) });
  const terminate = (a: Agreement) => setAsking({ title: `Ask to end agreement #${a.id}`, note: "The other company must confirm. Funded deliveries are refunded and the rest cancelled.", label: "Request termination", run: (h) => send("Request termination", { ...C.b2b, functionName: "requestTermination", args: [BigInt(a.id), h] }) });

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        {owed > BigInt(0) && <button disabled={!!busy} onClick={() => void send("Withdraw payments", { ...C.b2b, functionName: "withdraw", args: [USDC.address] }).then(() => claimable.refetch()).catch(() => {})} className="inline-flex items-center gap-2 rounded-full border border-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-[#1F5B3A]"><IconWallet className="size-4" /> Withdraw {fmtUsd6(owed.toString())}</button>}
        <PrimaryButton icon={IconPlus} onClick={() => setProposing(true)}>Propose an agreement</PrimaryButton>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconFileCertificate} tone="green" label="Active" value={all.filter((a) => a.status === "ACTIVE").length} delta="" note="agreements" />
        <StatCard deltaDir="none" icon={IconSignature} tone="orange" label="Awaiting signature" value={all.filter((a) => a.status === "PROPOSED").length} delta="" note="proposals" />
        <StatCard deltaDir="none" icon={IconWallet} tone="violet" label="To withdraw" value={fmtUsd6(owed.toString())} delta="" note="paid out of escrow" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs value={tab} onChange={setTab} items={[{ key: "open", label: "Open", count: all.filter(groups.open).length }, { key: "closed", label: "Closed", count: all.filter(groups.closed).length }]} /></div>
        <div className="grid gap-4 p-5">
          {!data ? <p className="text-sm text-ink/60">Reading agreements…</p> : all.filter(groups[tab]).length === 0 ? <Empty>No agreements here.</Empty> : all.filter(groups[tab]).map((a) => {
            const side = sideOf(a);
            const iSigned = side === "PROPOSER" ? a.proposerSigned : a.counterpartySigned;
            const seller = a.seller === side;
            const schedule = Array.from({ length: a.totalDeliveries }, (_, i) => a.deliveries.find((d) => Number(d.index) === i) ?? { id: `${a.id}-${i}`, index: String(i), status: "SCHEDULED", deliveredQty: null, goodsFunded: null, goodsPaid: null });
            const next = schedule.filter((d) => d.status === "SCHEDULED" || d.status === "FUNDED").slice(0, 3);
            const toFund = schedule.filter((d) => d.status === "SCHEDULED").slice(0, 2);
            const arriving = schedule.filter((d) => d.status === "DISPATCHED" || d.status === "ARRIVED");
            return (
              <div key={a.id} className="rounded-2xl border border-gray-100 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">Agreement #{a.id} · v{a.version} <StatusBadge tone={tone[a.status] ?? "neutral"}>{humanize(a.status)}</StatusBadge></p>
                    <p className="mt-1 text-ink/70">You {seller ? "sell" : "buy"} {humanize(a.mineralName)}: {a.totalDeliveries} × {fmtGrams(a.quantityPerDelivery)} at {fmtUsd6(a.pricePerKg)}/kg, every {Number(a.deliveryInterval) / DAY} days · with org {shortHex(side === "PROPOSER" ? a.counterpartyOrg.id : a.proposerOrg.id)}</p>
                    <p className="text-xs text-ink/60">{a.accepted} accepted · {a.missed} missed · {fmtGrams(a.gramsDelivered)} delivered{a.firstDueAt ? ` · first due ${fmtTime(a.firstDueAt)}` : ""}</p>
                  </div>
                  <EvidenceFiles anchor={a.termsHash} compact />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {a.status === "PROPOSED" && !iSigned && <Btn busy={!!busy} onClick={() => void send("Sign agreement", { ...C.b2b, functionName: "sign", args: [BigInt(a.id), a.version] }).then(done).catch(() => {})}>Sign v{a.version}</Btn>}
                  {a.status === "PROPOSED" && <Btn busy={!!busy} muted onClick={() => decline(a)}>{side === "PROPOSER" ? "Withdraw" : "Decline"}</Btn>}
                  {a.status === "ACTIVE" && seller && next.map((d) => <Btn key={d.id} busy={!!busy} onClick={() => setDispatching({ a, index: Number(d.index) })}>Dispatch delivery {Number(d.index) + 1}{d.status === "FUNDED" ? " (funded)" : ""}</Btn>)}
                  {a.status === "ACTIVE" && !seller && toFund.map((d) => <Btn key={`f${d.id}`} busy={!!busy} onClick={() => void fund(a, Number(d.index)).catch(() => {})}>Fund delivery {Number(d.index) + 1}</Btn>)}
                  {a.status === "ACTIVE" && !seller && arriving.map((d) => d.status === "DISPATCHED"
                    ? <Btn key={`c${d.id}`} busy={!!busy} onClick={() => void send("Confirm arrival", { ...C.b2b, functionName: "confirmArrival", args: [BigInt(a.id), BigInt(d.index)] }).then(done).catch(() => {})}>Confirm arrival {Number(d.index) + 1}</Btn>
                    : <span key={`a${d.id}`} className="flex gap-2"><Btn busy={!!busy} onClick={() => void send("Accept delivery", { ...C.b2b, functionName: "acceptDelivery", args: [BigInt(a.id), BigInt(d.index)] }).then(done).catch(() => {})}>Accept delivery {Number(d.index) + 1}</Btn><Btn busy={!!busy} muted onClick={() => rejectDelivery(a, Number(d.index))}>Reject</Btn></span>)}
                  {a.status === "ACTIVE" && !a.terminationRequested && <Btn busy={!!busy} muted onClick={() => terminate(a)}>Ask to end</Btn>}
                  {a.status === "ACTIVE" && a.terminationRequested && a.terminationRequestedBy !== side && <Btn busy={!!busy} onClick={() => void send("Confirm termination", { ...C.b2b, functionName: "confirmTermination", args: [BigInt(a.id)] }).then(done).catch(() => {})}>Confirm ending</Btn>}
                  {a.status === "ACTIVE" && a.terminationRequested && a.terminationRequestedBy === side && <Btn busy={!!busy} muted onClick={() => void send("Withdraw termination request", { ...C.b2b, functionName: "withdrawTerminationRequest", args: [BigInt(a.id)] }).then(done).catch(() => {})}>Withdraw request to end</Btn>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      {asking && (
        <Modal title={asking.title} subtitle={asking.note} onClose={() => setAsking(null)} footer={<><CancelButton onClick={() => setAsking(null)} /><SubmitButton form="reason-form">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
          <form id="reason-form" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            void (async () => asking.run(v.reason ? await anchor("B2B_REASON", { data: { reason: v.reason } }) : zeroHash))().then(() => (setAsking(null), done())).catch(() => {});
          }}>
            <Field label="Reason (optional, stored on IPFS)"><textarea name="reason" rows={3} className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
      {proposing && <ProposeModal onClose={() => setProposing(false)} onDone={done} />}
      {dispatching && <DispatchModal a={dispatching.a} index={dispatching.index} lots={(data?.lots ?? []).filter((l) => l.mineralName === dispatching.a.mineralName)} onClose={() => setDispatching(null)} onDone={done} />}
    </>
  );
}

function Btn({ children, onClick, busy, muted }: { children: React.ReactNode; onClick: () => void; busy: boolean; muted?: boolean }) {
  return <button disabled={busy} onClick={onClick} className={muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{children}</button>;
}

function ProposeModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Modal title="Propose a supply agreement" subtitle="Proposing signs version 1 with your wallet. The other company signs to make it active. Terms are pinned to IPFS." onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="propose-form">{busy ? "Waiting for wallet…" : "Sign & propose"}</SubmitButton></>}>
      <form id="propose-form" className="grid grid-cols-2 gap-4" onSubmit={(e) => {
        const v = formValues(e);
        const transporter = (v.transporter || zeroAddress) as Address;
        const arbiter = (v.arbiter || zeroAddress) as Address;
        if (!isAddress(v.counterparty) || (v.transporter && !isAddress(v.transporter)) || (v.arbiter && !isAddress(v.arbiter))) return toast("Check the wallet addresses", "error");
        const escrowed = v.escrow === "yes";
        void (async () => {
          const termsHash = await anchor("B2B_TERMS", { files, data: { terms: v.terms, ...v }, visibility: "PRIVATE" });
          await send("Propose agreement", {
            ...C.b2b,
            functionName: "propose",
            args: [v.counterparty as Address, {
              seller: Number(v.seller),
              supply: { mineralType: id(v.mineral), quantityPerDelivery: kgToGrams(v.qty), quantityToleranceBps: Math.round(Number(v.tolerance) * 100), minGradeBps: Math.round(Number(v.grade || 0) * 100), pricePerKg: usd6(v.price), totalDeliveries: Number(v.count), deliveryInterval: Number(v.interval) * DAY, firstDeliveryOffset: Number(v.first) * DAY },
              transport: { transporter, distanceKm: transporter === zeroAddress ? 0 : Number(v.distance || 0), feePerKm: transporter === zeroAddress ? BigInt(0) : usd6(v.fee || "0") },
              inspectionRequired: v.inspection === "yes",
              arbiter,
              paymentToken: escrowed ? USDC.address : zeroAddress,
              reviewPeriod: Number(v.review) * DAY,
              maxMissed: Number(v.maxMissed),
              proposalExpiresAt: daysFromNow(Number(v.valid)),
              termsHash,
            }],
          });
        })().then(() => (onClose(), onDone())).catch(() => {});
      }}>
        <Field label="Counterparty company wallet" className="col-span-2"><input name="counterparty" required placeholder="0x…" className={inputClass} /></Field>
        <Field label="Who sells"><Select name="seller" defaultValue="0"><option value="0">We sell</option><option value="1">They sell</option></Select></Field>
        <Field label="Mineral"><Select name="mineral" defaultValue="GOLD">{MINERALS.map((m) => <option key={m} value={m}>{humanize(m)}</option>)}</Select></Field>
        <Field label="Kg per delivery"><input name="qty" type="number" min="0.001" step="0.001" required className={inputClass} /></Field>
        <Field label="Quantity tolerance (%)"><input name="tolerance" type="number" min={0} max={20} step="0.1" defaultValue={5} className={inputClass} /></Field>
        <Field label="Price per kg (USD)"><input name="price" type="number" min="0.01" step="0.01" required className={inputClass} /></Field>
        <Field label="Minimum grade (%)"><input name="grade" type="number" min={0} max={100} step="0.01" className={inputClass} /></Field>
        <Field label="Number of deliveries"><input name="count" type="number" min={1} max={365} required defaultValue={12} className={inputClass} /></Field>
        <Field label="Every (days)"><input name="interval" type="number" min={1} max={365} required defaultValue={30} className={inputClass} /></Field>
        <Field label="First delivery in (days)"><input name="first" type="number" min={0} max={365} required defaultValue={14} className={inputClass} /></Field>
        <Field label="Missed deliveries allowed"><input name="maxMissed" type="number" min={0} max={365} required defaultValue={1} className={inputClass} /></Field>
        <Field label="Payment"><Select name="escrow" defaultValue="yes"><option value="yes">USDC through escrow</option><option value="no">Off-chain</option></Select></Field>
        <Field label="Buyer review period (days)"><input name="review" type="number" min={1} max={30} required defaultValue={7} className={inputClass} /></Field>
        <Field label="Inspection required"><Select name="inspection" defaultValue="yes"><option value="yes">Yes</option><option value="no">No</option></Select></Field>
        <Field label="Proposal open for (days)"><input name="valid" type="number" min={1} max={60} required defaultValue={14} className={inputClass} /></Field>
        <Field label="Transporter wallet (optional)" className="col-span-2"><input name="transporter" placeholder="0x… (leave empty for direct handover)" className={inputClass} /></Field>
        <Field label="Distance (km)"><input name="distance" type="number" min={0} className={inputClass} /></Field>
        <Field label="Fee per km (USD)"><input name="fee" type="number" min={0} step="0.01" className={inputClass} /></Field>
        <Field label="Arbiter wallet (optional)" className="col-span-2"><input name="arbiter" placeholder="0x… neutral party for disputes" className={inputClass} /></Field>
        <Field label="Terms (private)" className="col-span-2"><textarea name="terms" rows={3} required className={`${inputClass} h-auto py-3`} placeholder="Incoterms, sampling, packaging, governing law" /></Field>
        <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Supply agreement" label="Signed contract or annexes (optional)" /></div>
      </form>
    </Modal>
  );
}

function DispatchModal({ a, index, lots, onClose, onDone }: { a: Agreement; index: number; lots: FreeLot[]; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <Modal title={`Dispatch delivery ${index + 1} · agreement #${a.id}`} subtitle={`${fmtGrams(a.quantityPerDelivery)} of ${humanize(a.mineralName)} due (±${a.quantityToleranceBps / 100}%). The lots are committed to the buyer; ${a.transporter ? "give the shipment carrying them" : "custody is handed over directly"}.`} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="dispatch-form">{busy ? "Waiting for wallet…" : "Sign & dispatch"}</SubmitButton></>}>
      {lots.length === 0 ? <Empty>No free {humanize(a.mineralName)} lot to dispatch.</Empty> : (
        <form id="dispatch-form" className="grid gap-4" onSubmit={(e) => {
          const v = formValues(e);
          if (!picked.length) return toast("Pick at least one lot", "error");
          void (async () => {
            const evidenceHash = files.length ? await anchor("B2B_DISPATCH", { files, data: { agreement: a.id, delivery: index } }) : zeroHash;
            await send("Dispatch delivery", { ...C.b2b, functionName: "dispatchDelivery", args: [BigInt(a.id), BigInt(index), picked.map(BigInt), BigInt(v.shipment || 0), evidenceHash] });
          })().then(() => (onClose(), onDone())).catch(() => {});
        }}>
          <div className="grid gap-2">
            {lots.map((l) => (
              <label key={l.id} className="flex items-center gap-3 rounded-xl border border-gray-100 px-3 py-2">
                <input type="checkbox" checked={picked.includes(l.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, l.id] : p.filter((x) => x !== l.id)))} />
                Lot #{l.id} · {fmtGrams(l.quantity)}
              </label>
            ))}
          </div>
          <p className="text-xs text-ink/60">Picked {fmtGrams(lots.filter((l) => picked.includes(l.id)).reduce((n, l) => n + BigInt(l.quantity), BigInt(0)).toString())}</p>
          {a.transporter && <Field label="Shipment id"><input name="shipment" type="number" min={1} required className={inputClass} /></Field>}
          <FilePicker value={files} onChange={setFiles} docType="Delivery note" label="Delivery note, assay, export papers (optional)" />
        </form>
      )}
    </Modal>
  );
}
