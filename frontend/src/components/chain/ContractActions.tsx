"use client";

// Declarative contract actions. Each action names its contract function, the
// fields a person fills in, and how they become the call's arguments. The form
// anchors the inputs (and any files) as evidence, then signs through send():
// simulate → wallet → Basescan toast. Reverts come back as readable errors.

import { useState } from "react";
import { Card, CardTitle, CancelButton, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { MINERALS, ROLES, type ContractRef } from "@/lib/chain/contracts";
import { humanize } from "@/lib/subgraph";
import { isAddress, type Hex } from "viem";

export type FieldKind = "text" | "number" | "address" | "org" | "role" | "mineral" | "date" | "bool" | "select" | "textarea";
export type ActionField = { name: string; label: string; kind: FieldKind; hint?: string; options?: [string, string][]; optional?: boolean; placeholder?: string; defaultValue?: string };

export type ContractAction = {
  /** Button and dialog title. */
  title: string;
  /** What the action does and who may do it. */
  hint: string;
  contract: ContractRef;
  fn: string;
  fields: ActionField[];
  /** The call's arguments. `evidence` is the anchor of the inputs (and files), for the …Hash arguments. */
  args: (v: Record<string, string>, evidence: Hex) => readonly unknown[];
  /** Anchor kind for the evidence; omit when the call takes no hash. */
  evidence?: string;
  /** Offer a file picker for the evidence. */
  files?: boolean;
  danger?: boolean;
};

const yesNo: [string, string][] = [["yes", "Yes"], ["no", "No"]];

function Input({ f }: { f: ActionField }) {
  const common = { name: f.name, required: !f.optional, defaultValue: f.defaultValue, placeholder: f.placeholder, className: inputClass };
  switch (f.kind) {
    case "textarea":
      return <textarea {...common} rows={3} className={`${inputClass} h-auto py-3`} />;
    case "number":
      return <input {...common} type="number" step="any" min="0" />;
    case "date":
      return <input {...common} type="date" />;
    case "address":
      return <input {...common} placeholder={f.placeholder ?? "0x…"} pattern="^0x[0-9a-fA-F]{40}$" />;
    case "org":
      return <input {...common} placeholder={f.placeholder ?? "Company short name, or org id 0x…"} />;
    case "bool":
    case "role":
    case "mineral":
    case "select": {
      const opts = f.kind === "bool" ? yesNo : f.kind === "role" ? ROLES.map((r) => [r, humanize(r)] as [string, string]) : f.kind === "mineral" ? MINERALS.map((m) => [m, humanize(m)] as [string, string]) : (f.options ?? []);
      return <Select name={f.name} defaultValue={f.defaultValue ?? opts[0]?.[0]}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>;
    }
    default:
      return <input {...common} />;
  }
}

function ActionModal({ a, onClose }: { a: ContractAction; onClose: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Modal title={a.title} subtitle={a.hint} width={600} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="contract-action">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="contract-action"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          const v = formValues(e);
          const bad = a.fields.find((f) => f.kind === "address" && v[f.name] && !isAddress(v[f.name]));
          if (bad) return toast(`${bad.label}: not a wallet address`, "error");
          void (async () => {
            const evidence = (a.evidence ? await anchor(a.evidence, { files, data: v }) : ("0x" + "0".repeat(64))) as Hex;
            let args: readonly unknown[];
            try {
              args = a.args(v, evidence);
            } catch (err) {
              toast((err as Error).message, "error");
              throw err;
            }
            await send(a.title, { ...a.contract, functionName: a.fn, args });
          })().then(onClose).catch(() => {});
        }}
      >
        {a.fields.map((f) => (
          <Field key={f.name} label={f.optional ? `${f.label} (optional)` : f.label} hint={f.hint} className={f.kind === "textarea" || a.fields.length === 1 ? "sm:col-span-2" : ""}>
            <Input f={f} />
          </Field>
        ))}
        {a.files && <div className="sm:col-span-2"><FilePicker value={files} onChange={setFiles} docType={a.evidence ?? "Evidence"} label="Supporting documents (optional)" /></div>}
        {a.fields.length === 0 && <p className="text-sm text-ink/70 sm:col-span-2">No input needed: sign to proceed.</p>}
      </form>
    </Modal>
  );
}

/** A card listing actions; each opens its own signed form. */
export function ActionList({ title, hint, actions }: { title: string; hint?: string; actions: ContractAction[] }) {
  const [open, setOpen] = useState<ContractAction | null>(null);
  return (
    <Card className="p-5">
      <CardTitle>{title}</CardTitle>
      {hint && <p className="mt-1 text-sm text-ink/60">{hint}</p>}
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {actions.map((a) => (
          <li key={a.title}>
            <button onClick={() => setOpen(a)} className={`w-full rounded-2xl border px-4 py-3 text-left hover:bg-page ${a.danger ? "border-danger/40" : "border-gray-100"}`}>
              <b className={`block text-sm font-semibold ${a.danger ? "text-danger" : ""}`}>{a.title}</b>
              <span className="mt-0.5 block text-xs text-ink/60">{a.hint}</span>
              <span className="mt-1 block font-mono text-[11px] text-ink/40">{a.fn}()</span>
            </button>
          </li>
        ))}
      </ul>
      {open && <ActionModal a={open} onClose={() => setOpen(null)} />}
    </Card>
  );
}

/* --------------------------------------------------------- arg helpers */

/** A whole number from a form value; throws a readable error. */
export const uint = (v: string, what = "Value") => {
  if (!/^\d+$/.test((v ?? "").trim())) throw new Error(`${what} must be a whole number`);
  return BigInt(v.trim());
};
/** A percentage (0–100) as basis points. */
export const pctToBps = (v: string) => {
  const n = Number(v);
  if (!(n >= 0 && n <= 100)) throw new Error("Percent must be between 0 and 100");
  return Math.round(n * 100);
};
/** Comma or space separated list. */
export const list = (v: string) => (v ?? "").split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
