"use client";

import { useState } from "react";
import { IconAlertTriangle, IconPlus, IconUmbrella } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Field, Modal, PageHeader, PrimaryButton, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { CRUMB, CapBar, Fact, StatusBadge, TH, claimTone } from "@/components/warehouse/common";
import { useStore } from "@/lib/store";
import { createClaim, daysUntil, inStore, kgFmt, lotValueUsd, submitClaim, usd } from "@/lib/warehouse";

export default function InsurancePage() {
  const s = useStore((x) => x);
  const [open, setOpen] = useState(false);
  const p = s.whPolicy;
  const stored = inStore(s).reduce((n, l) => n + lotValueUsd(l), 0);
  const pct = Math.round((stored / p.coverUsd) * 100);
  const under = stored > p.coverUsd;
  return (
    <>
      <PageHeader crumb={CRUMB} title="Insurance" subtitle="Cover on goods in storage, checked against what is in store right now, and claims for damaged or lost lots."
        actions={<PrimaryButton icon={IconPlus} onClick={() => setOpen(true)}>Prepare a claim</PrimaryButton>} />
      {under && <div className="flex items-center gap-3 rounded-[22px] bg-danger-soft px-5 py-4 text-sm text-danger"><IconAlertTriangle className="size-5" /> Under-insured: {usd(stored)} in store against {usd(p.coverUsd)} of cover. Raise the cover with {p.insurer}.</div>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconUmbrella}>Policy</CardTitle>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <Fact label="Insurer">{p.insurer}</Fact>
            <Fact label="Policy">{p.number}</Fact>
            <Fact label="Cover">{usd(p.coverUsd)}</Fact>
            <Fact label="Expires"><span className={daysUntil(p.expires) <= 60 ? "text-accent" : ""}>{p.expires} ({daysUntil(p.expires)} days)</span></Fact>
          </div>
        </Card>
        <Card className="p-5">
          <CardTitle>Value in store vs cover</CardTitle>
          <p className="mt-4 text-3xl font-bold">{usd(stored)}<span className="text-base font-normal text-ink/60"> of {usd(p.coverUsd)}</span></p>
          <div className="mt-3"><CapBar pct={pct} /></div>
          <p className="mt-2 text-xs text-ink/55">{pct}% of cover used, at reference mineral prices. Warning at 80%.</p>
        </Card>
      </div>
      <Card className="px-2 pt-5 pb-3">
        <div className="px-3"><CardTitle>Claims</CardTitle></div>
        <table className="mt-3 w-full text-left text-sm">
          <TH cols={["Claim", "Lot", "Reason", "Amount", "Created", "Status", ""]} />
          <tbody>
            {s.whClaims.map((c) => (
              <tr key={c.id} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3 font-medium">{c.id}</td><td className="px-3">{c.lotId}</td><td className="px-3">{c.reason}</td><td className="px-3">{usd(c.amountUsd)}</td><td className="px-3">{c.created}</td>
                <td className="px-3"><StatusBadge tone={claimTone[c.status]}>{c.status}</StatusBadge></td>
                <td className="px-3 text-right">{c.status === "Draft" && <button onClick={() => (submitClaim(c.id), toast("Claim submitted"))} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs hover:border-[#1F5B3A]">Submit</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {open && (
        <Modal title="Prepare a claim" subtitle="The lot's history and photos are attached for the insurer." onClose={() => setOpen(false)} footer={<><CancelButton onClick={() => setOpen(false)} /><SubmitButton form="claim">Submit claim</SubmitButton></>}>
          <form id="claim" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            createClaim(v.lot, v.reason, Number(v.amount), true);
            toast(`Claim submitted to ${p.insurer}`);
            setOpen(false);
          }}>
            <Field label="Lot"><Select name="lot" required defaultValue="">{[<option key="" value="" disabled>Select a lot</option>, ...s.whLots.map((l) => <option key={l.id} value={l.id}>{l.id} · {l.mineral} · {kgFmt(l.kg)} · {usd(lotValueUsd(l))}</option>)]}</Select></Field>
            <Field label="What happened"><textarea name="reason" required rows={3} className={`${inputClass} h-auto py-3`} /></Field>
            <Field label="Amount claimed (USD)"><input name="amount" required inputMode="decimal" className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
