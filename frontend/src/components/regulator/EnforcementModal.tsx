"use client";

import { useState } from "react";
import { CancelButton, Field, Modal, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { useSubgraph } from "@/lib/subgraph";
import { issueDirective, type DirectiveKind } from "@/lib/regulator";

const KINDS: { kind: DirectiveKind; hint: string; days: number }[] = [
  { kind: "Compliance directive", hint: "Orders a fix by a deadline. The site keeps operating. Kept in your RMB case file (no directive contract).", days: 20 },
  { kind: "Fine", hint: "Administrative fine under the mining law, kept in your RMB case file (no fine contract).", days: 30 },
  { kind: "Provisional suspension", hint: "Signed on-chain (MineSiteRegistry.suspendSite): mining and new lots stop at once. You lift it after a passing re-inspection.", days: 14 },
];

type SiteOpt = { id: string; district: string; status: string };

/** Directive, fine or provisional suspension for a site, optionally from a field inspection. */
export function EnforcementModal({ siteId, siteName, inspectionId, finding = "", initial = "Compliance directive", onClose }: { siteId: string; siteName: string; inspectionId?: string; finding?: string; initial?: DirectiveKind; onClose: () => void }) {
  const [kind, setKind] = useState<DirectiveKind>(initial);
  const { send, busy, isConnected } = useChain();
  const anchor = useAnchor();
  const sites = useSubgraph<{ sites: SiteOpt[] }>(["enforce-sites"], `{ sites(first: 500, where: { status_in: ["ACTIVE", "DORMANT"] }, orderBy: registeredAt, orderDirection: desc) { id district status } }`, {}, { enabled: kind === "Provisional suspension" });
  const k = KINDS.find((x) => x.kind === kind)!;
  const suspend = kind === "Provisional suspension";
  return (
    <Modal
      title={`Enforcement action · ${siteName}`}
      subtitle={inspectionId ? `From field inspection ${inspectionId}.` : undefined}
      onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><button type="submit" form="enf-form" disabled={!!busy} className={`rounded-full px-6 py-3 text-[15px] font-medium text-white disabled:opacity-50 ${suspend ? "bg-danger hover:bg-red-700" : "bg-[#1F5B3A] hover:bg-primary"}`}>{busy ? "Waiting for wallet…" : suspend ? "Sign suspension" : `Issue ${kind.toLowerCase()}`}</button></>}
    >
      <form
        id="enf-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
          const record = () => issueDirective({ siteId, kind, finding: v.finding, required: v.required, dueDays: Number(v.days), amountRwf: kind === "Fine" ? Number(v.amount) : undefined, inspectionId });
          if (!suspend) {
            const { id } = record();
            toast(`${id} issued to ${siteName}`, "success");
            return onClose();
          }
          if (!isConnected) return toast("Connect your regulator wallet to sign the suspension", "error");
          if (!v.chainSite) return toast("Choose the site on-chain", "error");
          void (async () => {
            const h = await anchor("SUSPENSION_ORDER", { data: { site: v.chainSite, finding: v.finding, required: v.required, dueDays: v.days, inspectionId: inspectionId ?? null } });
            await send(`Suspend site #${v.chainSite}`, { ...C.sites, functionName: "suspendSite", args: [BigInt(v.chainSite), h] });
            record();
          })().then(onClose).catch(() => {});
        }}
      >
        <Field label="Action" className="col-span-2" hint={k.hint}>
          <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as DirectiveKind)}>
            {KINDS.map((x) => <option key={x.kind}>{x.kind}</option>)}
          </Select>
        </Field>
        {suspend && (
          <Field label="Site on-chain" className="col-span-2" hint="Only active or dormant sites can be suspended.">
            <Select name="chainSite" defaultValue="" required>
              <option value="">{sites.isLoading ? "Reading sites…" : sites.data?.sites.length ? "Select the site" : "No active site on-chain"}</option>
              {(sites.data?.sites ?? []).map((s) => <option key={s.id} value={s.id}>Site #{s.id} · {s.district} · {s.status.toLowerCase()}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Finding" className="col-span-2"><textarea name="finding" required rows={2} defaultValue={finding} className={`${inputClass} h-auto py-3`} placeholder="What you observed, with the legal basis" /></Field>
        <Field label="Required remediation" className="col-span-2"><textarea name="required" required rows={2} className={`${inputClass} h-auto py-3`} placeholder="What the company must do and show" /></Field>
        <Field label="Deadline (days)"><input key={kind} name="days" type="number" min={1} max={180} required defaultValue={k.days} className={inputClass} /></Field>
        {kind === "Fine" ? <Field label="Amount (RWF)"><input name="amount" type="number" min={1000} step={1000} required defaultValue={500000} className={inputClass} /></Field> : <span />}
      </form>
    </Modal>
  );
}
