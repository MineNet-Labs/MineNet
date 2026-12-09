"use client";

import { useCallback, useState } from "react";
import { IconBuildingBank, IconPlus, IconSearch, IconShieldLock } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatusBadge, inputClass, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, TermBadge, fmtDate, regTone, shortHash, useAdmin } from "@/components/admin/common";
import { REGULATOR_ORGS, ROLE_INFO, onboardRegulator, orgName, renewRegulator, revokeRegulator, type RegOrgId, type RegulatorAccount } from "@/lib/admin";
import { useQueryParam } from "@/lib/useQueryParam";
import { useChain } from "@/components/chain/useChain";
import { C, dateToUnix, id, orgIdOf, roleId } from "@/lib/chain/contracts";
import { isAddress, type Address } from "viem";

const inYear = () => new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10);

/** Step 1: the institution. Step 2: the person and their appointment. */
function OnboardModal({ onClose }: { onClose: () => void }) {
  const { roles } = useAdmin();
  const [org, setOrg] = useState<RegOrgId | "">("");
  const { send, busy } = useChain();
  const licensed = roles.filter((c) => c.enabled && c.authority === org);
  return (
    <Modal
      title="Onboard a regulator"
      subtitle="Grants the REGULATOR role (MineNetRegistry.onboard). Only the admin can create regulators; every regulator acts for one institution."
      width={640}
      onClose={onClose}
      footer={
        <>
          <CancelButton onClick={onClose} />
          <button type="submit" form="reg-form" disabled={!org || !!busy} className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40">{busy ? "Waiting for wallet…" : "Sign & onboard regulator"}</button>
        </>
      }
    >
      <form
        id="reg-form"
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!org) return;
          const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
          const wallet = v.wallet.trim();
          if (!isAddress(wallet)) return toast("Enter a valid wallet address", "error");
          // On-chain first (MineNetRegistry.onboard as admin); the name and title stay off-chain.
          void send(`Onboard ${org} regulator`, { ...C.registry, functionName: "onboard", args: [wallet as Address, roleId("REGULATOR"), orgIdOf(org), id(v.appointment.trim()), dateToUnix(v.term)] })
            .then(() => {
              const res = onboardRegulator({ orgId: org, name: v.name, title: v.title, wallet, appointment: v.appointment, termEnds: new Date(v.term).getTime() });
              if (!res.ok) toast(res.error ?? "Recorded on-chain; local roster not updated", "error");
              onClose();
            })
            .catch(() => {});
        }}
      >
        <div>
          <p className="text-label">1. Regulator organisation</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {REGULATOR_ORGS.map((o) => (
              <label key={o.id} className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 transition ${org === o.id ? "border-[#1F5B3A] bg-primary-soft" : "border-gray-200 hover:border-gray-300"}`}>
                <input type="radio" name="org" value={o.id} checked={org === o.id} onChange={() => setOrg(o.id)} className="mt-1 size-4 accent-[#1F5B3A]" />
                <span>
                  <span className="block text-sm font-semibold">{o.id}</span>
                  <span className="block text-xs text-ink/60">{o.name}</span>
                </span>
              </label>
            ))}
          </div>
          {org && (
            <p className="mt-2 text-xs text-ink/60">
              {org} licenses: {licensed.length ? licensed.map((c) => ROLE_INFO[c.role].label).join(", ") : "no roles yet (set them in Roles & Authorities)"}.
            </p>
          )}
        </div>
        <fieldset disabled={!org} className="space-y-4 disabled:opacity-50">
          <p className="text-label">2. The regulator</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input name="name" required className={inputClass} placeholder="e.g. Eng. Alice Mukamana" /></Field>
            <Field label="Title"><input name="title" required className={inputClass} placeholder="e.g. Mine Inspector" /></Field>
          </div>
          <Field label="Wallet address" hint="The regulator's own account; it can't belong to a licensed company."><input name="wallet" required className={`${inputClass} font-mono text-sm`} placeholder="0x…" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Appointment letter ref." hint="Its hash is stored on-chain."><input name="appointment" required className={inputClass} placeholder={org ? `${org}/HR/APT/2026/…` : ""} /></Field>
            <Field label="Term ends" hint="The role stops working after this date."><input name="term" type="date" required defaultValue={inYear()} className={inputClass} /></Field>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

function RenewModal({ r, onClose }: { r: RegulatorAccount; onClose: () => void }) {
  const [now] = useState(() => Date.now());
  return (
    <Modal title={`Renew term · ${r.name}`} subtitle={`${r.orgId} · ${r.title}. Records the renewed appointment (MineNetRegistry.updateLicence).`} width={520} onClose={onClose} footer={<><CancelButton onClick={onClose} /><button type="submit" form="renew" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Renew</button></>}>
      <form
        id="renew"
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
          const res = renewRegulator(r.id, v.appointment, new Date(v.term).getTime());
          if (!res.ok) return toast(res.error ?? "Could not renew", "error");
          toast(`${r.name}'s term renewed`);
          onClose();
        }}
      >
        <Field label="Renewed appointment letter ref."><input name="appointment" required defaultValue={r.appointment} className={inputClass} /></Field>
        <Field label="New term end"><input name="term" type="date" required defaultValue={new Date(Math.max(now, r.termEnds) + 365 * 86_400_000).toISOString().slice(0, 10)} className={inputClass} /></Field>
      </form>
    </Modal>
  );
}

function RevokeModal({ r, onClose }: { r: RegulatorAccount; onClose: () => void }) {
  return (
    <Modal title={`Revoke ${r.name}`} subtitle="Removes the REGULATOR role (revokeRole). The account loses every regulator action at once; past decisions stay on record." width={520} onClose={onClose} footer={<><CancelButton onClick={onClose} /><button type="submit" form="revoke" className="rounded-full bg-danger px-6 py-3 text-[15px] font-medium text-white hover:bg-red-700">Revoke role</button></>}>
      <form
        id="revoke"
        onSubmit={(e) => {
          e.preventDefault();
          const res = revokeRegulator(r.id, String(new FormData(e.currentTarget).get("reason") ?? ""));
          if (!res.ok) return toast(res.error ?? "Could not revoke", "error");
          toast(`${r.name}'s regulator role revoked`);
          onClose();
        }}
      >
        <Field label="Reason (kept in the admin log)"><textarea name="reason" required rows={3} className={`${inputClass} h-auto py-3`} placeholder="e.g. Left the institution; appointment withdrawn by letter …" /></Field>
      </form>
    </Modal>
  );
}

/** Regulator accounts by institution: onboard, renew the term, revoke. */
export default function RegulatorsPage() {
  const { regulators, active } = useAdmin();
  const [org, setOrg] = useState("all");
  const [q, setQ] = useState("");
  const [onboard, setOnboard] = useState(false);
  const [renew, setRenew] = useState<RegulatorAccount | null>(null);
  const [revoke, setRevoke] = useState<RegulatorAccount | null>(null);
  useQueryParam("q", useCallback((v: string) => setQ(v), []));
  useQueryParam("new", useCallback(() => setOnboard(true), []));

  const t = q.trim().toLowerCase();
  const rows = regulators.filter((r) => (org === "all" || r.orgId === org) && (!t || [r.id, r.name, r.title, r.orgId, r.wallet].some((x) => x.toLowerCase().includes(t))));

  return (
    <>
      <PageHeader crumb={CRUMB} title="Regulators" subtitle="Government regulator accounts. Only the admin creates them, always for one institution; regulators then license every other participant." actions={<PrimaryButton icon={IconPlus} onClick={() => setOnboard(true)}>Onboard regulator</PrimaryButton>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {REGULATOR_ORGS.map((o) => (
          <button key={o.id} onClick={() => setOrg(org === o.id ? "all" : o.id)} className={`rounded-2xl border-[1.5px] bg-white p-4 text-left transition ${org === o.id ? "border-[#1F5B3A]" : "border-gray-100 hover:border-gray-200"}`}>
            <span className="grid size-10 place-items-center rounded-xl bg-primary-soft"><IconBuildingBank className="size-5 text-[#1F5B3A]" /></span>
            <p className="mt-3 font-heading text-[26px] leading-none font-bold">{active.filter((r) => r.orgId === o.id).length}</p>
            <p className="mt-1.5 text-sm font-semibold">{o.id}</p>
            <p className="text-xs text-ink/55">{o.mandate}</p>
          </button>
        ))}
      </div>

      <Card className="pt-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-200 px-5">
          <Tabs items={[{ key: "all", label: "All", count: regulators.length }, ...REGULATOR_ORGS.map((o) => ({ key: o.id, label: o.id, count: regulators.filter((r) => r.orgId === o.id).length }))]} value={org} onChange={setOrg} />
          <label className="mb-2 flex h-10 w-full max-w-[280px] items-center gap-2 rounded-full border border-gray-200 px-4">
            <IconSearch className="size-4 text-ink/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID or wallet…" aria-label="Search regulators" className="w-full bg-transparent text-sm outline-none" />
          </label>
        </div>
        {rows.length === 0 ? (
          <Empty>No regulators match.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-head text-left text-ink/60">
                <tr>
                  {["Regulator", "Organisation", "Wallet", "Appointment", "Term", "Status", ""].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.id} className={r.status === "Revoked" ? "text-ink/50" : ""}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-ink">{r.name}</p>
                      <p className="text-xs text-ink/55">{r.id} · {r.title}</p>
                    </td>
                    <td className="px-5 py-4"><span className="font-semibold">{r.orgId}</span><span className="block text-xs text-ink/50">{orgName(r.orgId)}</span></td>
                    <td className="px-5 py-4 font-mono text-xs">{shortHash(r.wallet)}</td>
                    <td className="px-5 py-4"><span className="text-xs">{r.appointment}</span><span className="block text-xs text-ink/50">since {fmtDate(r.onboarded)}</span></td>
                    <td className="px-5 py-4">{r.status === "Active" ? <TermBadge termEnds={r.termEnds} /> : "—"}</td>
                    <td className="px-5 py-4"><StatusBadge tone={regTone[r.status]}>{r.status}</StatusBadge></td>
                    <td className="px-5 py-4">
                      {r.status === "Active" && (
                        <span className="flex justify-end gap-2">
                          <button onClick={() => setRenew(r)} className="rounded-full border border-gray-200 px-3.5 py-1.5 text-xs font-medium hover:bg-page">Renew term</button>
                          <button onClick={() => setRevoke(r)} className="rounded-full border border-danger/30 px-3.5 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft">Revoke</button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="flex items-center gap-2 border-t border-gray-100 px-5 py-4 text-xs text-ink/55">
          <IconShieldLock className="size-4 shrink-0 text-[#1F5B3A]" />
          Suspending an account or a company is a regulator power (suspend, suspendOrg). The admin can only create, renew or revoke regulator accounts.
        </p>
      </Card>

      {onboard && <OnboardModal onClose={() => setOnboard(false)} />}
      {renew && <RenewModal r={renew} onClose={() => setRenew(null)} />}
      {revoke && <RevokeModal r={revoke} onClose={() => setRevoke(null)} />}
    </>
  );
}
