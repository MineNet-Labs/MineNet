"use client";

import { useState } from "react";
import { IconUserShield } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, StatusBadge, SubmitButton, formValues } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { confirmAction } from "@/components/ui/Confirm";
import { HrGate } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C, SiteSeat } from "@/lib/chain/contracts";
import { SITES_QUERY, workerLabel, type SiteFull, type useCompanyHr } from "@/lib/chain/hr";
import { useSubgraph } from "@/lib/subgraph";
import { zeroHash } from "viem";

const SEATS: { key: "manager" | "hr" | "inspector"; seat: number; label: string; does: string }[] = [
  { key: "manager", seat: SiteSeat.Manager, label: "Site manager", does: "Runs the site: sites, reports, lots and hiring requests." },
  { key: "hr", seat: SiteSeat.Hr, label: "HR officer", does: "Hiring, workers, attendance, leave and payments." },
  { key: "inspector", seat: SiteSeat.Inspector, label: "Site inspector", does: "Checks shift reports and clears lots at site QC." },
];

/** Who runs each site on-chain (WorkforceManager site seats): the company account appoints, replaces or removes them. */
export default function TeamPage() {
  return (
    <>
      <PageHeader title="Team" subtitle="Each site has a manager, an HR officer and a site inspector. Only the company account appoints them; each must be an active worker of the company with a wallet." />
      <HrGate what="manage your team">{(hr) => <Team hr={hr} />}</HrGate>
    </>
  );
}

function Team({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { send, busy } = useChain();
  const { data, refetch } = useSubgraph<{ sites: SiteFull[] }>(["sites-full", hr.org], SITES_QUERY, { org: hr.org ?? "" }, { enabled: Boolean(hr.org), refetchMs: 20_000 });
  const [appoint, setAppoint] = useState<{ site: SiteFull; seat: (typeof SEATS)[number] } | null>(null);
  const isCompany = hr.me.has("MINER");
  const sites = data?.sites ?? [];

  const remove = async (site: SiteFull, seat: (typeof SEATS)[number]) => {
    if (!(await confirmAction({ title: `Remove the ${seat.label.toLowerCase()} of site #${site.id}?`, message: "They lose the seat's permissions at once.", confirmLabel: "Remove", tone: "danger" }))) return;
    await send(`Remove ${seat.label.toLowerCase()}`, { ...C.workforce, functionName: "appointSiteSeat", args: [BigInt(site.id), seat.seat, zeroHash] }).then(() => refetch()).catch(() => {});
  };

  if (!data) return <p className="text-sm text-ink/60">Reading your sites…</p>;
  if (!sites.length) return <Empty>Register a mine site first; seats belong to a site.</Empty>;
  return (
    <>
      {!isCompany && <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Only the company account can change seats. You can see who holds them.</p>}
      {sites.map((s) => (
        <Card key={s.id} className="p-5">
          <CardTitle icon={IconUserShield}>Site #{s.id} · {s.district}</CardTitle>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {SEATS.map((seat) => {
              const holder = s[seat.key];
              return (
                <li key={seat.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span><b className="font-medium">{seat.label}</b><span className="block text-xs text-ink/60">{seat.does}</span></span>
                  <span className="flex items-center gap-3">
                    {holder ? <StatusBadge tone="success">{workerLabel(holder.id)}</StatusBadge> : <span className="text-ink/50">Vacant</span>}
                    {isCompany && <button onClick={() => setAppoint({ site: s, seat })} className="text-xs font-medium text-[#1F5B3A] underline">{holder ? "Replace" : "Appoint"}</button>}
                    {isCompany && holder && <button disabled={!!busy} onClick={() => void remove(s, seat)} className="text-xs text-ink/60 underline">Remove</button>}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}

      {appoint && (
        <Modal title={`${appoint.seat.label} · site #${appoint.site.id}`} subtitle="Choose an active worker with a wallet. Register new staff on the Workers page first." onClose={() => setAppoint(null)} footer={<><CancelButton onClick={() => setAppoint(null)} /><SubmitButton form="seat-form">{busy ? "Waiting for wallet…" : "Sign & appoint"}</SubmitButton></>}>
          {hr.workers.filter((w) => w.active).length === 0 ? <Empty>No active workers yet.</Empty> : (
            <form id="seat-form" className="grid gap-4" onSubmit={(e) => {
              const v = formValues(e);
              void send(`Appoint ${appoint.seat.label.toLowerCase()}`, { ...C.workforce, functionName: "appointSiteSeat", args: [BigInt(appoint.site.id), appoint.seat.seat, v.worker as `0x${string}`] }).then(() => (setAppoint(null), void refetch())).catch(() => {});
            }}>
              <Field label="Worker">
                <Select name="worker" required defaultValue="">
                  <option value="" disabled>Select worker</option>
                  {hr.workers.filter((w) => w.active).map((w) => <option key={w.id} value={w.id}>{workerLabel(w.id)}{w.site ? ` · site #${w.site.id}` : ""}</option>)}
                </Select>
              </Field>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
