"use client";

// A shift or period report filed on-chain (SiteOperations.submitReport):
// headcount, incidents, output per mineral, and (period reports only) tunnel
// status changes. The full report and photos are pinned to IPFS.

import { useState } from "react";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { CancelButton, Field, Modal, SubmitButton, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, MINERALS, id, kgToGrams, randomId, short32 } from "@/lib/chain/contracts";
import { REPORT_KINDS, TUNNEL_STATUSES, type HrSite } from "@/lib/chain/hr";

export type TunnelRow = { tunnelName: string; status: string; site: { id: string } };
type Output = { mineral: string; kg: string };
type Change = { name: string; status: string };

const toUnix = (local: string) => BigInt(Math.floor(new Date(local).getTime() / 1000));
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/**
 * Modal that files a site report.
 * @param sites The company's sites.
 * @param tunnels Known tunnels, for status changes.
 * @param initial Preset kind, site and tunnel change (e.g. from the shafts page).
 */
export function SiteReportModal({ sites, tunnels = [], initial, onClose, onDone }: { sites: HrSite[]; tunnels?: TunnelRow[]; initial?: { kind?: 0 | 1; siteId?: string; change?: Change }; onClose: () => void; onDone?: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [kind, setKind] = useState<0 | 1>(initial?.kind ?? 1);
  const [siteId, setSiteId] = useState(initial?.siteId ?? sites[0]?.id ?? "");
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [changes, setChanges] = useState<Change[]>(initial?.change ? [initial.change] : []);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const siteTunnels = tunnels.filter((t) => t.site.id === siteId);

  return (
    <Modal
      title={kind === 1 ? "Shift report" : "Period report"}
      subtitle="Filed on-chain for the site inspector to check. Use a period report to open, pause or close a tunnel."
      onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="report-form">{busy ? "Waiting for wallet…" : "Sign & submit"}</SubmitButton></>}
    >
      <form
        id="report-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const start = toUnix(String(f.get("start"))), end = toUnix(String(f.get("end")));
          if (end <= start) return toast("The end must be after the start", "error");
          if (end > BigInt(Math.floor(Date.now() / 1000))) return toast("The end can't be in the future", "error");
          const outs = outputs.filter((o) => Number(o.kg) > 0);
          const tun = kind === 0 ? changes.filter((c) => c.name.trim()) : [];
          if (tun.some((c) => new TextEncoder().encode(c.name.trim()).length > 31)) return toast("Keep tunnel names under 32 characters", "error");
          void (async () => {
            const reportHash = await anchor(kind === 1 ? "SHIFT_REPORT" : "PERIOD_REPORT", { files, data: { siteId, notes: String(f.get("notes") ?? ""), outputs: outs, tunnels: tun } });
            await send(kind === 1 ? "Submit shift report" : "Submit period report", {
              ...C.siteOps,
              functionName: "submitReport",
              args: [
                BigInt(siteId),
                {
                  kind,
                  shiftRef: kind === 1 ? randomId() : short32(""),
                  periodStart: start,
                  periodEnd: end,
                  workersOnSite: Number(f.get("workers") || 0),
                  incidents: Number(f.get("incidents") || 0),
                  reportHash,
                  outputs: outs.map((o) => ({ mineralType: id(o.mineral), quantity: kgToGrams(o.kg) })),
                  tunnels: tun.map((c) => ({ tunnelId: short32(c.name.trim()), status: Number(c.status) })),
                },
              ],
            });
          })().then(() => (onDone?.(), onClose())).catch(() => {});
        }}
      >
        <Field label="Report">
          <Select value={String(kind)} onChange={(e) => setKind(Number(e.target.value) as 0 | 1)}>{REPORT_KINDS.map((k, i) => <option key={k} value={String(i)}>{k === "Shift" ? "Shift log" : "Period report"}</option>).reverse()}</Select>
        </Field>
        <Field label="Site"><Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>{sites.map((s) => <option key={s.id} value={s.id}>#{s.id} · {s.district}</option>)}</Select></Field>
        <Field label="From"><input name="start" type="datetime-local" required className={inputClass} /></Field>
        <Field label="To"><input name="end" type="datetime-local" required defaultValue={nowLocal()} className={inputClass} /></Field>
        <Field label="Workers on site"><input name="workers" type="number" min={0} defaultValue={0} className={inputClass} /></Field>
        <Field label="Safety incidents"><input name="incidents" type="number" min={0} defaultValue={0} className={inputClass} /></Field>

        <div className="col-span-2 space-y-2">
          <div className="flex items-center justify-between text-sm"><span className="font-medium text-ink/80">Output</span><button type="button" onClick={() => setOutputs((o) => [...o, { mineral: MINERALS[0], kg: "" }])} className="inline-flex items-center gap-1 text-xs font-medium text-[#1F5B3A]"><IconPlus className="size-3.5" /> Add mineral</button></div>
          {outputs.map((o, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <Select value={o.mineral} onChange={(e) => setOutputs((all) => all.map((x, j) => (j === i ? { ...x, mineral: e.target.value } : x)))}>{MINERALS.map((m) => <option key={m} value={m}>{m.charAt(0) + m.slice(1).toLowerCase()}</option>)}</Select>
              <input type="number" min={0} step="0.001" placeholder="kg" value={o.kg} onChange={(e) => setOutputs((all) => all.map((x, j) => (j === i ? { ...x, kg: e.target.value } : x)))} className={inputClass} />
              <button type="button" onClick={() => setOutputs((all) => all.filter((_, j) => j !== i))} aria-label="Remove"><IconTrash className="size-4 text-ink/50" /></button>
            </div>
          ))}
        </div>

        {kind === 0 && (
          <div className="col-span-2 space-y-2">
            <div className="flex items-center justify-between text-sm"><span className="font-medium text-ink/80">Tunnel changes</span><button type="button" onClick={() => setChanges((c) => [...c, { name: "", status: "1" }])} className="inline-flex items-center gap-1 text-xs font-medium text-[#1F5B3A]"><IconPlus className="size-3.5" /> Add tunnel</button></div>
            {changes.map((c, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                <input list="known-tunnels" placeholder="Tunnel name (e.g. SHAFT-A)" value={c.name} onChange={(e) => setChanges((all) => all.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} className={inputClass} />
                <Select value={c.status} onChange={(e) => setChanges((all) => all.map((x, j) => (j === i ? { ...x, status: e.target.value } : x)))}>{TUNNEL_STATUSES.map((s, k) => (k ? <option key={s} value={String(k)}>{s}</option> : null))}</Select>
                <button type="button" onClick={() => setChanges((all) => all.filter((_, j) => j !== i))} aria-label="Remove"><IconTrash className="size-4 text-ink/50" /></button>
              </div>
            ))}
            <datalist id="known-tunnels">{siteTunnels.map((t) => <option key={t.tunnelName} value={t.tunnelName} />)}</datalist>
          </div>
        )}

        <Field label="Notes (IPFS, private)" className="col-span-2"><textarea name="notes" rows={3} className={`${inputClass} h-auto py-3`} /></Field>
        <div className="col-span-2"><FilePicker value={files} onChange={setFiles} docType="Site report" label="Report, photos (optional)" /></div>
      </form>
    </Modal>
  );
}
