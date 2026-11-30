"use client";

import { useState } from "react";
import { IconCamera, IconX } from "@tabler/icons-react";
import { CancelButton, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { getState, useStore } from "@/lib/store";
import {
  TOLERANCE_PCT, attempt, bayRoom, checkBay, depositorName, kgFmt, moveLot, raiseCase, receive, release, rejectRelease, resolveCase, investigate, suggestBay,
  type CaseKind, type WhCase, type WhInbound, type WhLot, type WhRelease,
} from "@/lib/warehouse";

const num = (v: string) => Number(String(v).replace(/,/g, ""));

/** Photos taken at the gate or at handover (names kept; the backend stores the files). */
function Photos({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div>
      <p className="mb-2 text-label">Photos</p>
      <div className="flex flex-wrap items-center gap-2">
        {value.map((p) => (
          <span key={p} className="inline-flex items-center gap-1 rounded-full bg-page px-3 py-1.5 text-xs">
            {p}
            <button type="button" aria-label={`Remove ${p}`} onClick={() => onChange(value.filter((x) => x !== p))}><IconX className="size-3.5" /></button>
          </span>
        ))}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-gray-300 px-4 py-1.5 text-sm hover:border-[#1F5B3A]">
          <IconCamera className="size-4 text-[#1F5B3A]" /> Add photo
          <input type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={(e) => onChange([...value, ...Array.from(e.target.files ?? []).map((f) => f.name)])} />
        </label>
      </div>
    </div>
  );
}

/** Gate receiving: seal check, weighing, bay, photos and the driver's signature. */
export function ReceiveModal({ inb, onClose }: { inb: WhInbound; onClose: () => void }) {
  const bays = useStore((s) => s.whBays);
  const suggested = suggestBay(getState(), inb.mineral, inb.dispatchedKg);
  const [gross, setGross] = useState("");
  const [tare, setTare] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const net = num(gross) - num(tare);
  const diff = gross && tare && net > 0 ? ((net - inb.dispatchedKg) / inb.dispatchedKg) * 100 : null;
  return (
    <Modal title={`Receive ${inb.lotId}`} subtitle={`${inb.mineral} · ${kgFmt(inb.dispatchedKg)} dispatched by ${inb.transporter} · expected seal ${inb.seal}`} onClose={onClose} width={640}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="receive-form">Receive lot</SubmitButton></>}>
      <form
        id="receive-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          const v = formValues(e);
          let problem: string | null | undefined;
          const err = attempt(() => { problem = receive(inb.id, { gross: num(v.gross), tare: num(v.tare), sealOk: v.sealOk === "yes", sealSeen: v.sealSeen, bay: v.bay, photos, driverSigned: v.signed === "on" }); });
          if (err) return toast(err, "error");
          toast(problem ? `${problem}: ${inb.lotId} held in quarantine and a case opened` : `${inb.lotId} received and receipt issued`, problem ? "info" : "success");
          onClose();
        }}
      >
        <Field label="Seal number on the truck"><input name="sealSeen" required defaultValue="" placeholder={inb.seal} className={`${inputClass} uppercase`} /></Field>
        <Field label="Seal condition">
          <Select name="sealOk" required defaultValue="yes"><option value="yes">Intact</option><option value="no">Broken or tampered</option></Select>
        </Field>
        <Field label="Gross weight (kg)"><input name="gross" required inputMode="decimal" value={gross} onChange={(e) => setGross(e.target.value)} className={inputClass} /></Field>
        <Field label="Tare weight (kg)"><input name="tare" required inputMode="decimal" value={tare} onChange={(e) => setTare(e.target.value)} className={inputClass} /></Field>
        <div className="rounded-2xl bg-page px-4 py-3 text-sm sm:col-span-2">
          {diff === null ? <span className="text-ink/60">Net weight and the difference from dispatch appear here.</span> : (
            <span className={Math.abs(diff) > TOLERANCE_PCT ? "font-medium text-danger" : "text-[#1F5B3A]"}>
              Net {kgFmt(net)} · {diff > 0 ? "+" : ""}{diff.toFixed(2)}% vs dispatch {Math.abs(diff) > TOLERANCE_PCT ? `(over ±${TOLERANCE_PCT}%: the lot will be held and a case opened)` : "(within tolerance)"}
            </span>
          )}
        </div>
        <Field label="Storage bay" hint={suggested ? `Suggested: ${suggested} (most room for ${inb.mineral})` : "No bay has room; it will go to quarantine."}>
          <Select name="bay" required defaultValue={suggested ?? "Q-01"}>
            {bays.filter((b) => b.minerals.includes(inb.mineral)).map((b) => <option key={b.id} value={b.id}>{b.id} · {b.zone} · {kgFmt(Math.max(0, bayRoom(getState(), b.id)))} free</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2"><Photos value={photos} onChange={setPhotos} /></div>
        <label className="flex items-start gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="signed" className="mt-0.5 size-4 accent-[#1F5B3A]" />
          <span>{inb.driver} ({inb.vehicle}) signed the handover with their wallet.</span>
        </label>
      </form>
    </Modal>
  );
}

export function MoveModal({ lot, onClose }: { lot: WhLot; onClose: () => void }) {
  const bays = useStore((s) => s.whBays);
  return (
    <Modal title={`Move ${lot.id}`} subtitle={`${lot.mineral} · ${kgFmt(lot.kg)} · now in ${lot.bay}`} onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="move-form">Move lot</SubmitButton></>}>
      <form id="move-form" onSubmit={(e) => {
        const v = formValues(e);
        const err = attempt(() => moveLot(lot.id, v.bay));
        if (err) return toast(err, "error");
        toast(`${lot.id} moved to ${v.bay}`);
        onClose();
      }}>
        <Field label="New bay" hint="Only bays allowed to hold this mineral are listed.">
          <Select name="bay" required defaultValue="">
            <option value="" disabled>Select a bay</option>
            {bays.filter((b) => b.id !== lot.bay && b.minerals.includes(lot.mineral)).map((b) => {
              const err = checkBay(getState(), b.id, lot.mineral, lot.kg);
              return <option key={b.id} value={b.id} disabled={!!err}>{b.id} · {b.zone} · {kgFmt(Math.max(0, bayRoom(getState(), b.id)))} free{err ? " (full)" : ""}</option>;
            })}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}

/** Handover of a released lot: re-weigh, new seal, transporter's signature. */
export function HandoverModal({ r, lot, onClose }: { r: WhRelease; lot: WhLot; onClose: () => void }) {
  const [photos, setPhotos] = useState<string[]>([]);
  return (
    <Modal title={`Hand over ${lot.id}`} subtitle={`To ${r.transporter} for ${r.destination}. Stock record: ${kgFmt(lot.kg)}.`} onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="handover-form">Release lot</SubmitButton></>}>
      <form id="handover-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
        const v = formValues(e);
        const err = attempt(() => release(r.id, { kg: num(v.kg), newSeal: v.seal, transporterSigned: v.signed === "on" }));
        if (err) return toast(err, "error");
        toast(`${lot.id} released. Dispatch note issued`);
        onClose();
      }}>
        <Field label="Weight at release (kg)"><input name="kg" required inputMode="decimal" defaultValue="" placeholder={String(lot.kg)} className={inputClass} /></Field>
        <Field label="New seal number"><input name="seal" required placeholder="SL-48901" className={`${inputClass} uppercase`} /></Field>
        <div className="sm:col-span-2"><Photos value={photos} onChange={setPhotos} /></div>
        <label className="flex items-start gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="signed" className="mt-0.5 size-4 accent-[#1F5B3A]" />
          <span>The {r.transporter} driver signed the handover with their wallet.</span>
        </label>
      </form>
    </Modal>
  );
}

export function RejectReleaseModal({ r, onClose }: { r: WhRelease; onClose: () => void }) {
  return (
    <Modal title={`Reject ${r.id}`} subtitle={`${depositorName(getState(), r.requestedBy)} is told the reason.`} onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="reject-form">Reject request</SubmitButton></>}>
      <form id="reject-form" onSubmit={(e) => {
        const v = formValues(e);
        const err = attempt(() => rejectRelease(r.id, v.note));
        if (err) return toast(err, "error");
        toast(`${r.id} rejected`, "info");
        onClose();
      }}>
        <Field label="Reason"><textarea name="note" required rows={3} className={`${inputClass} h-auto py-3`} /></Field>
      </form>
    </Modal>
  );
}

const KINDS: CaseKind[] = ["Weight mismatch", "Broken seal", "Damage", "Compliance flag", "Count variance"];
export function RaiseCaseModal({ lot, onClose }: { lot?: WhLot; onClose: () => void }) {
  const lots = useStore((s) => s.whLots).filter((l) => l.status !== "Released");
  return (
    <Modal title="Open a case" subtitle="The lot is put on hold until the case is resolved." onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="case-form">Open case</SubmitButton></>}>
      <form id="case-form" className="grid gap-4" onSubmit={(e) => {
        const v = formValues(e);
        raiseCase(v.lot, v.kind as CaseKind, v.detail);
        toast(`Case opened; ${v.lot} is on hold`, "info");
        onClose();
      }}>
        <Field label="Lot">
          <Select name="lot" required defaultValue={lot?.id ?? ""}>
            <option value="" disabled>Select a lot</option>
            {lots.map((l) => <option key={l.id} value={l.id}>{l.id} · {l.mineral} · {l.bay}</option>)}
          </Select>
        </Field>
        <Field label="What happened">
          <Select name="kind" required defaultValue="Damage">{KINDS.map((k) => <option key={k}>{k}</option>)}</Select>
        </Field>
        <Field label="Details"><textarea name="detail" required rows={3} className={`${inputClass} h-auto py-3`} /></Field>
      </form>
    </Modal>
  );
}

export function CaseActionModal({ c, mode, onClose }: { c: WhCase; mode: "investigate" | "resolve"; onClose: () => void }) {
  const lot = useStore((s) => s.whLots.find((l) => l.id === c.lotId));
  const weight = c.kind === "Weight mismatch" || c.kind === "Count variance";
  return (
    <Modal title={mode === "resolve" ? `Resolve ${c.id}` : `Investigate ${c.id}`} subtitle={`${c.kind} on ${c.lotId}: ${c.detail}`} onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="case-act">{mode === "resolve" ? "Resolve and release hold" : "Save findings"}</SubmitButton></>}>
      <form id="case-act" className="grid gap-4" onSubmit={(e) => {
        const v = formValues(e);
        const err = attempt(() => (mode === "resolve" ? resolveCase(c.id, v.findings, v.kg ? num(v.kg) : undefined) : investigate(c.id, v.findings)));
        if (err) return toast(err, "error");
        toast(mode === "resolve" ? `${c.id} resolved` : "Findings saved");
        onClose();
      }}>
        <Field label="Findings"><textarea name="findings" required rows={4} defaultValue={c.findings ?? ""} className={`${inputClass} h-auto py-3`} /></Field>
        {mode === "resolve" && weight && lot && (
          <Field label="Accepted weight (kg)" hint={`Leave empty to keep ${kgFmt(lot.kg)}. The receipt is updated to match.`}><input name="kg" inputMode="decimal" className={inputClass} /></Field>
        )}
      </form>
    </Modal>
  );
}
