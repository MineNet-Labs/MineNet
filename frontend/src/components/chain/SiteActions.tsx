"use client";

// Site actions a mining company signs on MineSiteRegistry: declare a site
// dormant, reactivate it, declare a mineral reserve, record a safety measure.
// Evidence (safety plan, survey, photos) is pinned to IPFS first.

import { useState } from "react";
import { CancelButton, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, MINERALS, id, kgToGrams } from "@/lib/chain/contracts";
import { SAFETY_MEASURES, type SiteFull } from "@/lib/chain/hr";

export type SiteAction = "dormant" | "reactivate" | "reserve" | "safety";

const COPY: Record<SiteAction, { title: string; subtitle: string; doc: string; label: string; tx: string }> = {
  dormant: { title: "Declare dormant", subtitle: "Stops mining at the site. Attach the safety plan for the dormant period.", doc: "Safety plan", label: "Safety plan", tx: "Declare site dormant" },
  reactivate: { title: "Reactivate site", subtitle: "Resumes mining. Attach evidence the site is safe to work again.", doc: "Reactivation evidence", label: "Evidence", tx: "Reactivate site" },
  reserve: { title: "Declare a reserve", subtitle: "Your estimate of a mineral's reserve at the site; a regulator can verify it.", doc: "Reserve report", label: "Geological report", tx: "Declare reserve" },
  safety: { title: "Record a safety measure", subtitle: "Fencing, backfilling, signs and other measures, with photos.", doc: "Safety evidence", label: "Photos or report", tx: "Record safety measure" },
};

/** Modal that signs one site action. */
export function SiteActionModal({ site, action, onClose, onDone }: { site: SiteFull; action: SiteAction; onClose: () => void; onDone?: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const c = COPY[action];
  const siteId = BigInt(site.id);

  return (
    <Modal title={`${c.title} · site #${site.id}`} subtitle={c.subtitle} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="site-action">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="site-action"
        className="grid gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          if ((action === "dormant" || action === "reactivate") && !files.length) return toast(`Attach the ${c.label.toLowerCase()}`, "error");
          void (async () => {
            const hash = await anchor(action.toUpperCase(), { files, data: { siteId: site.id, ...v } });
            if (action === "dormant") await send(c.tx, { ...C.sites, functionName: "declareDormant", args: [siteId, hash] });
            if (action === "reactivate") await send(c.tx, { ...C.sites, functionName: "reactivateSite", args: [siteId, hash] });
            if (action === "reserve") await send(c.tx, { ...C.sites, functionName: "declareReserve", args: [siteId, id(v.mineral), kgToGrams(v.kg), hash] });
            if (action === "safety") await send(c.tx, { ...C.sites, functionName: "recordSafetyMeasure", args: [siteId, Number(v.measure), hash] });
          })().then(() => (onDone?.(), onClose())).catch(() => {});
        }}
      >
        {action === "reserve" && (
          <>
            <Field label="Mineral"><Select name="mineral" defaultValue={MINERALS[0]}>{MINERALS.map((m) => <option key={m} value={m}>{m.charAt(0) + m.slice(1).toLowerCase()}</option>)}</Select></Field>
            <Field label="Estimated reserve (kg)"><input name="kg" type="number" min="0.001" step="0.001" required className={inputClass} /></Field>
          </>
        )}
        {action === "safety" && <Field label="Measure"><Select name="measure" defaultValue="0">{SAFETY_MEASURES.map((m, i) => <option key={m} value={String(i)}>{m}</option>)}</Select></Field>}
        <Field label="Notes (IPFS, private)"><textarea name="notes" rows={3} className={`${inputClass} h-auto py-3`} /></Field>
        <FilePicker value={files} onChange={setFiles} docType={c.doc} label={c.label} required={action === "dormant" || action === "reactivate"} />
      </form>
    </Modal>
  );
}

/** Which actions fit a site's status. */
export function actionsFor(status: string): SiteAction[] {
  if (status === "ACTIVE") return ["safety", "reserve", "dormant"];
  if (status === "DORMANT") return ["safety", "reserve", "reactivate"];
  if (status === "SUSPENDED") return ["safety"];
  return [];
}
export const ACTION_LABEL: Record<SiteAction, string> = { dormant: "Declare dormant", reactivate: "Reactivate", reserve: "Declare reserve", safety: "Safety measure" };
