"use client";

import { CancelButton, Empty, Field, Modal, SubmitButton, formValues } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { useMe } from "@/components/chain/ChainUI";
import { useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { INSPECTION_LOTS_QUERY, type InspLot } from "@/lib/chain/finance";
import { humanize, useSubgraph } from "@/lib/subgraph";

/** Lots that can be inspected: cleared at the site by the company inspector, with no inspection under way. */
export const inspectable = (l: InspLot) => l.siteQc === "CLEARED" && !l.inspections.some((i) => i.status === "ASSIGNED");

/**
 * Requests an independent inspection of a lot (InspectionRegistry.requestInspection):
 * the platform draws an inspector at random from the licensing authority's roster.
 */
export function RequestInspectionModal({ initialLot = "", onClose }: { initialLot?: string; onClose: () => void }) {
  const me = useMe();
  const { send, busy, isConnected } = useChain();
  const { data } = useSubgraph<{ lots: InspLot[] }>(["inspection-lots", me.orgId], INSPECTION_LOTS_QUERY, { org: me.orgId ?? "" }, { enabled: Boolean(me.orgId) });
  const lots = (data?.lots ?? []).filter(inspectable);

  return (
    <Modal
      title="Request an inspection"
      subtitle="An independent inspector is drawn at random from your licensing authority's roster. Your wallet signs the request."
      onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="insp-form">{busy ? "Waiting for wallet…" : "Sign & request"}</SubmitButton></>}
    >
      {!isConnected ? <Empty>Connect your wallet first.</Empty> : !data ? <p className="text-sm text-ink/60">Reading your lots…</p> : lots.length === 0 ? (
        <Empty>No lot is ready: a lot must first be cleared at the site by your company inspector (On-chain operations → Record QC), with no inspection already under way.</Empty>
      ) : (
        <form
          id="insp-form"
          className="grid gap-4"
          onSubmit={(e) => {
            const v = formValues(e);
            void send("Request inspection", { ...C.inspections, functionName: "requestInspection", args: [BigInt(v.lot)] }).then(onClose).catch(() => {});
          }}
        >
          <Field label="Lot">
            <Select name="lot" required defaultValue={lots.some((l) => l.id === initialLot) ? initialLot : lots[0].id}>
              {lots.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {humanize(l.mineralName)} · site #{l.site?.id ?? "—"}</option>)}
            </Select>
          </Field>
        </form>
      )}
    </Modal>
  );
}
