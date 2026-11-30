"use client";

import Link from "next/link";
import { useState } from "react";
import { IconUserCheck } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Field, Modal, PageHeader, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { CRUMB, StatusBadge, lotTone, permHint, useCan } from "@/components/warehouse/common";
import { useStore } from "@/lib/store";
import { attempt, inStore, kgFmt, lotValueUsd, owedBy, rwf, setRate, usd, type WhDepositor } from "@/lib/warehouse";

export default function DepositorsPage() {
  const s = useStore((x) => x);
  const canFees = useCan("fees");
  const [edit, setEdit] = useState<WhDepositor | null>(null);
  return (
    <>
      <PageHeader crumb={CRUMB} title="Depositors" subtitle="Who stores goods here, what each holds, their storage rate and what they owe." />
      <div className="grid gap-5 lg:grid-cols-2">
        {s.whDepositors.map((d) => {
          const lots = inStore(s).filter((l) => l.depositorId === d.id);
          const owed = owedBy(s, d.id);
          return (
            <Card key={d.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <CardTitle icon={IconUserCheck}>{d.name}</CardTitle>
                <span className="rounded-full bg-page px-3 py-1 text-xs">{d.kind}</span>
              </div>
              <p className="mt-1 text-sm text-ink/60">{d.contact} · wallet {d.wallet}</p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <span><span className="block text-xs text-ink/55">In store</span><b>{kgFmt(lots.reduce((n, l) => n + l.kg, 0))}</b></span>
                <span><span className="block text-xs text-ink/55">Value</span><b>{usd(lots.reduce((n, l) => n + lotValueUsd(l), 0))}</b></span>
                <span><span className="block text-xs text-ink/55">Owes</span><b className={owed ? "text-danger" : ""}>{rwf(owed)}</b></span>
              </div>
              <ul className="mt-4 space-y-1.5 text-sm">
                {lots.map((l) => <li key={l.id} className="flex justify-between gap-2"><Link href={`/warehouse/stock/${l.id}`} className="hover:text-[#1F5B3A]">{l.id} · {l.mineral} · {kgFmt(l.kg)}</Link><StatusBadge tone={lotTone[l.status]}>{l.status}</StatusBadge></li>)}
                {lots.length === 0 && <li className="text-ink/55">Nothing in store.</li>}
              </ul>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4 text-sm">
                <span>Rate: <b>{rwf(d.rateRwf)}</b> per kg per day</span>
                <button disabled={!canFees} title={!canFees ? permHint("fees") : undefined} onClick={() => setEdit(d)} className="rounded-full border border-gray-200 px-4 py-2 hover:border-[#1F5B3A] disabled:opacity-50">Change rate</button>
              </div>
            </Card>
          );
        })}
      </div>
      {edit && (
        <Modal title={`Storage rate for ${edit.name}`} subtitle="Used for next month's invoice." onClose={() => setEdit(null)} footer={<><CancelButton onClick={() => setEdit(null)} /><SubmitButton form="rate">Save rate</SubmitButton></>}>
          <form id="rate" onSubmit={(e) => { const v = formValues(e); const err = attempt(() => setRate(edit.id, Number(v.rate))); if (err) return toast(err, "error"); toast("Rate saved"); setEdit(null); }}>
            <Field label="RWF per kg per day"><input name="rate" required inputMode="decimal" defaultValue={edit.rateRwf} className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
