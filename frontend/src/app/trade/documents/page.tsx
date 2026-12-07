"use client";

import { useState } from "react";
import { ME_ORG } from "@/lib/tradeData";
import { IconAlertOctagon, IconDownload, IconLink, IconShieldCheck, IconTrash, IconUpload } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Field, StatusBadge, Modal, Pagination, PrimaryButton, RowMenu, SubmitButton, formValues, inputClass, toast, usePaged } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FOOTNOTE, FilterBar, THead, Td, TradeHeader, useTableControls, ask } from "@/components/trade/common";
import { downloadFile } from "@/lib/csv";
import { simHash, today } from "@/lib/data";
import { nextId, update, useStore } from "@/lib/store";
import type { TradeDoc, TradeDocKind } from "@/lib/trade";

const KINDS: TradeDocKind[] = ["Contract", "Assay certificate", "Invoice", "Packing list", "Certificate of origin", "Delivery note", "Payment proof"];
const TABS: Record<string, (d: TradeDoc) => boolean> = {
  All: () => true,
  Contracts: (d) => d.kind === "Contract",
  Certificates: (d) => d.kind === "Assay certificate" || d.kind === "Certificate of origin",
  "Shipping & delivery": (d) => d.kind === "Packing list" || d.kind === "Delivery note",
  Finance: (d) => d.kind === "Invoice" || d.kind === "Payment proof",
};

const download = (d: TradeDoc) => downloadFile(`${d.fileName.replace(/\.pdf$/, "")}.txt`, [d.name.toUpperCase(), "", `Type: ${d.kind}`, `Linked record: ${d.ref}`, `Issued by / party: ${d.party}`, `Date: ${d.date}`, "", "Copy generated from the MineNet trade record."].join("\n"));

export default function TradeDocumentsPage() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState("All");
  const [upload, setUpload] = useState(false);
  // Any lot this trader holds or lists that RMB has frozen.
  const held = new Set([...s.tradeLots.map((l) => l.id), ...s.tradeListings.filter((l) => l.seller === ME_ORG).map((l) => l.lotId)]);
  const frozen = s.quarantines.filter((q) => q.status === "Frozen" && held.has(q.lotId));
  const refs = [...s.contracts.map((c) => c.id), ...s.orders.map((o) => o.id), ...s.payments.map((p) => p.id), ...s.tradeListings.filter((l) => l.seller === ME_ORG).map((l) => l.id)];

  const { rows, controls } = useTableControls(
    s.tradeDocs.filter(TABS[tab]),
    (d) => `${d.name} ${d.ref} ${d.party}`,
    { label: "Filter", options: KINDS, get: (d) => d.kind },
    [{ label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) }, { label: "Name A–Z", by: (a, b) => a.name.localeCompare(b.name) }],
  );
  const { rows: page, pager } = usePaged(rows, 8);

  return (
    <>
      <TradeHeader title="Trade Documents & Traceability" subtitle="Contracts, certificates, invoices and delivery papers, plus the ITSCI / RMTS tag manifests, assays and chain-of-custody proof of every lot you hold." actions={<PrimaryButton icon={IconUpload} onClick={() => setUpload(true)}>Upload document</PrimaryButton>} />

      {frozen.length > 0 && (
        <div role="alert" className="flex flex-wrap items-start gap-3 rounded-[22px] bg-danger-soft px-5 py-4 text-danger">
          <IconAlertOctagon className="mt-0.5 size-6 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Regulatory freeze on {frozen.length} lot{frozen.length === 1 ? "" : "s"} you hold</p>
            {frozen.map((q) => (
              <p key={q.id} className="text-sm">
                {q.lotId}: {q.reason}. {q.detail} It cannot be listed, sold, blended or dispatched until RMB lifts the flag.
              </p>
            ))}
          </div>
        </div>
      )}

      <Card className="pt-5">
        <div className="px-5">
          <CardTitle icon={IconLink} iconClass="text-[#1F5B3A]">Lot traceability</CardTitle>
          <p className="mt-1 text-sm text-ink/60">Tag manifest, assay and chain-of-custody proof for each lot in your custody. Proofs are hashes anchored on Base; anyone can verify them.</p>
        </div>
        <div className="mt-4 overflow-x-auto px-3">
          <table className="w-full min-w-[860px] text-left">
            <THead cols={["Lot", "Mineral · origin", "Assay certificate", "Chain-of-custody proof", "Regulatory status", ""]} />
            <tbody>
              {s.tradeLots.map((l) => {
                const q = s.quarantines.find((x) => x.lotId === l.id && x.status === "Frozen");
                const proof = simHash(`custody|${l.id}|${l.assay}`);
                return (
                  <tr key={l.id} className="border-b border-gray-100 text-[13px] last:border-0">
                    <Td strong>{l.id}<span className="block text-xs font-normal text-ink/60">{l.eligibleKg.toLocaleString()} kg eligible</span></Td>
                    <Td>{l.mineral}<span className="block text-xs text-ink/60">{l.origin}</span></Td>
                    <Td>{l.assay}</Td>
                    <Td><span className="font-mono text-xs" title={proof}>{proof.slice(0, 10)}…{proof.slice(-6)}</span></Td>
                    <Td>{q ? <StatusBadge tone="danger">Frozen · {q.reason}</StatusBadge> : <StatusBadge tone="success" icon={IconShieldCheck}>Clear</StatusBadge>}</Td>
                    <td className="px-2 text-right">
                      <RowMenu items={[
                        { label: "Tag manifest", icon: IconDownload, onClick: () => downloadFile(`${l.id}-tag-manifest.txt`, [`ITSCI / RMTS TAG MANIFEST · ${l.id}`, "", `Mineral: ${l.mineral} (${l.product})`, `Origin: ${l.origin}`, `Eligible weight: ${l.eligibleKg} kg`, `Assay: ${l.assay}`, "", "Tags are issued by the ITSCI field agent at the mine site and checked at every handover."].join("\n")) },
                        { label: "Chain-of-custody proof", icon: IconLink, onClick: () => downloadFile(`${l.id}-custody-proof.txt`, [`CHAIN-OF-CUSTODY PROOF · ${l.id}`, "", `Proof hash: ${proof}`, `Assay: ${l.assay}`, `Regulatory status: ${q ? `FROZEN (${q.reason})` : "clear"}`, "", "Verify the hash on Base against the lot's passport."].join("\n")) },
                      ]} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="h-4" />
      </Card>

      <FilterBar tabs={Object.keys(TABS)} value={tab} onChange={setTab} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Documents</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Document", "Type", "Linked record", "Party", "Date", ""]} />
            <tbody>
              {page.map((d) => (
                <tr key={d.id} className="border-b border-gray-100 text-[13px] last:border-0">
                  <Td strong>{d.name}<span className="block text-xs font-normal text-ink/60">{d.fileName}</span></Td>
                  <Td>{d.kind}</Td>
                  <Td>{d.ref}</Td>
                  <Td>{d.party}</Td>
                  <Td>{d.date}</Td>
                  <td className="px-2 text-right">
                    <RowMenu items={[
                      { label: "Download PDF", icon: IconDownload, onClick: () => download(d) },
                      { label: "Delete", icon: IconTrash, danger: true, onClick: () => ask({ title: `Delete ${d.name}?`, message: "It is removed from the trade documents. The linked record keeps its history.", confirmLabel: "Delete", tone: "danger" }, () => (update((x) => ({ tradeDocs: x.tradeDocs.filter((y) => y.id !== d.id) })), toast("Document deleted"))) },
                    ]} />
                  </td>
                </tr>
              ))}
              {page.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-sm text-ink/60">No documents here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="documents" />
      </Card>
      {FOOTNOTE}

      {upload && (
        <Modal title="Upload document" subtitle="Attach it to the contract, order, payment or listing it belongs to." onClose={() => setUpload(false)} footer={<><CancelButton onClick={() => setUpload(false)} /><SubmitButton form="doc-form">Upload</SubmitButton></>}>
          <form
            id="doc-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files?.[0];
              update((x) => ({ tradeDocs: [{ id: nextId(x.tradeDocs.map((d) => d.id), "TD-", 4), name: v.name, kind: v.kind as TradeDocKind, ref: v.ref, party: v.party, date: today(), fileName: file?.name ?? `${v.name}.pdf` }, ...x.tradeDocs] }));
              toast(`${v.name} uploaded`);
              setUpload(false);
            }}
          >
            <Field label="Name" className="col-span-2"><input name="name" required className={inputClass} placeholder="e.g. Commercial invoice INV-2026-121" /></Field>
            <Field label="Type"><Select name="kind" defaultValue="Invoice">{KINDS.map((k) => <option key={k}>{k}</option>)}</Select></Field>
            <Field label="Linked record"><Select name="ref" defaultValue={refs[0]}>{refs.map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Party"><input name="party" required className={inputClass} defaultValue={ME_ORG} /></Field>
            <Field label="File"><input name="file" type="file" required accept=".pdf,.png,.jpg" className="block w-full pt-2 text-sm" /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
