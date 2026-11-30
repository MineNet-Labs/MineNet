"use client";

import { useState } from "react";
import { CancelButton, Field, Modal, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { issueDirective, type DirectiveKind } from "@/lib/regulator";

const KINDS: { kind: DirectiveKind; hint: string; days: number }[] = [
  { kind: "Compliance directive", hint: "Orders a fix by a deadline. The site keeps operating.", days: 20 },
  { kind: "Fine", hint: "Administrative fine under the mining law; recorded as a payment due to RMB.", days: 30 },
  { kind: "Provisional suspension", hint: "Stops mining at once (MineSiteRegistry.suspendSite). The company cannot reactivate it; you lift it after a passing re-inspection.", days: 14 },
];

/** Directive, fine or provisional suspension for a site, optionally from a field inspection. */
export function EnforcementModal({ siteId, siteName, inspectionId, finding = "", initial = "Compliance directive", onClose }: { siteId: string; siteName: string; inspectionId?: string; finding?: string; initial?: DirectiveKind; onClose: () => void }) {
  const [kind, setKind] = useState<DirectiveKind>(initial);
  const k = KINDS.find((x) => x.kind === kind)!;
  return (
    <Modal
      title={`Enforcement action · ${siteName}`}
      subtitle={inspectionId ? `From field inspection ${inspectionId}. Signed with your RMB key and anchored.` : "Signed with your RMB key and anchored."}
      onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><button type="submit" form="enf-form" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${kind === "Provisional suspension" ? "bg-danger hover:bg-red-700" : "bg-[#1F5B3A] hover:bg-primary"}`}>Issue {kind.toLowerCase()}</button></>}
    >
      <form
        id="enf-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
          const { id, recommended } = issueDirective({ siteId, kind, finding: v.finding, required: v.required, dueDays: Number(v.days), amountRwf: kind === "Fine" ? Number(v.amount) : undefined, inspectionId });
          toast(recommended ? `Suspension recommended (${id}); it takes effect when the senior regulator approves` : `${id} issued to ${siteName}`, recommended ? "info" : "success");
          onClose();
        }}
      >
        <Field label="Action" className="col-span-2" hint={k.hint}>
          <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as DirectiveKind)}>
            {KINDS.map((x) => <option key={x.kind}>{x.kind}</option>)}
          </Select>
        </Field>
        <Field label="Finding" className="col-span-2"><textarea name="finding" required rows={2} defaultValue={finding} className={`${inputClass} h-auto py-3`} placeholder="What you observed, with the legal basis" /></Field>
        <Field label="Required remediation" className="col-span-2"><textarea name="required" required rows={2} className={`${inputClass} h-auto py-3`} placeholder="What the company must do and show" /></Field>
        <Field label="Deadline (days)"><input key={kind} name="days" type="number" min={1} max={180} required defaultValue={k.days} className={inputClass} /></Field>
        {kind === "Fine" ? <Field label="Amount (RWF)"><input name="amount" type="number" min={1000} step={1000} required defaultValue={500000} className={inputClass} /></Field> : <span />}
      </form>
    </Modal>
  );
}
