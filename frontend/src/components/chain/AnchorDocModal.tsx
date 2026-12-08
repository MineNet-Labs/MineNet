"use client";

// Adds a supporting document (certificate, permit, customs form…) to a lot:
// the file is pinned to IPFS and its hash anchored on the lot's passport
// (LotPassport.anchorDocument), so anyone can later check it is unchanged.

import { useState } from "react";
import { CancelButton, Empty, Field, Modal, SubmitButton, formValues, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FilePicker, useMe, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C } from "@/lib/chain/contracts";
import { fmtGrams, humanize, useSubgraph } from "@/lib/subgraph";

const DOC_TYPES = ["Certificate of origin", "Assay certificate", "Export permit", "Customs declaration", "Transport document", "Tax receipt", "Other"];

/** Modal that pins a document to IPFS and anchors it on one of the company's lots. */
export function AnchorDocModal({ lotId, onClose }: { lotId?: string; onClose: () => void }) {
  const me = useMe();
  const { send, busy, isConnected } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const { data } = useSubgraph<{ lots: { id: string; mineralName: string | null; quantity: string }[] }>(
    ["doc-lots", me.orgId],
    `query($org: String!) { lots(first: 300, where: { owner_: { organization: $org } }, orderBy: registeredAt, orderDirection: desc) { id mineralName quantity } }`,
    { org: me.orgId ?? "" },
    { enabled: Boolean(me.orgId) },
  );
  const lots = data?.lots ?? [];

  return (
    <Modal title="Add a document to a lot" subtitle="The file is stored on IPFS (private) and its fingerprint is anchored on the lot's passport. Your wallet signs it." onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="doc-form">{busy ? "Waiting for wallet…" : "Sign & anchor"}</SubmitButton></>}>
      {!isConnected ? <Empty>Connect your wallet first.</Empty> : !data ? <p className="text-sm text-ink/60">Reading your lots…</p> : lots.length === 0 ? <Empty>Your company has no lots on-chain yet. Documents for a lot are anchored on its passport.</Empty> : (
        <form
          id="doc-form"
          className="grid gap-4"
          onSubmit={(e) => {
            const v = formValues(e);
            if (!files.length) return toast("Attach the document", "error");
            void (async () => {
              const docHash = await anchor("LOT_DOCUMENT", { files: files.map((f) => ({ ...f, docType })), data: { lot: v.lot, docType } });
              await send("Anchor document", { ...C.passport, functionName: "anchorDocument", args: [BigInt(v.lot), docHash] });
            })().then(onClose).catch(() => {});
          }}
        >
          <Field label="Lot"><Select name="lot" required defaultValue={lots.some((l) => l.id === lotId) ? lotId : lots[0].id}>{lots.map((l) => <option key={l.id} value={l.id}>Lot #{l.id} · {humanize(l.mineralName)} · {fmtGrams(l.quantity)}</option>)}</Select></Field>
          <Field label="Document type"><Select value={docType} onChange={(e) => setDocType(e.target.value)}>{DOC_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <FilePicker value={files} onChange={setFiles} docType={docType} label="File" required />
        </form>
      )}
    </Modal>
  );
}
