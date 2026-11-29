"use client";

import { useState } from "react";
import { IconDownload, IconTrash, IconUpload } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Field, Modal, Pagination, PrimaryButton, RowMenu, SubmitButton, formValues, inputClass, toast, usePaged } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FOOTNOTE, FilterBar, THead, Td, TradeHeader, useTableControls, ask } from "@/components/trade/common";
import { downloadFile } from "@/lib/csv";
import { today } from "@/lib/data";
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
  const refs = [...s.contracts.map((c) => c.id), ...s.orders.map((o) => o.id), ...s.payments.map((p) => p.id), ...s.tradeListings.filter((l) => l.seller === "Kamonyi Minerals").map((l) => l.id)];

  const { rows, controls } = useTableControls(
    s.tradeDocs.filter(TABS[tab]),
    (d) => `${d.name} ${d.ref} ${d.party}`,
    { label: "Filter", options: KINDS, get: (d) => d.kind },
    [{ label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) }, { label: "Name A–Z", by: (a, b) => a.name.localeCompare(b.name) }],
  );
  const { rows: page, pager } = usePaged(rows, 8);

  return (
    <>
      <TradeHeader title="Trade Documents" subtitle="Contracts, certificates, invoices and delivery papers, each linked to its record." actions={<PrimaryButton icon={IconUpload} onClick={() => setUpload(true)}>Upload document</PrimaryButton>} />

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
            <Field label="Party"><input name="party" required className={inputClass} defaultValue="Kamonyi Minerals" /></Field>
            <Field label="File"><input name="file" type="file" required accept=".pdf,.png,.jpg" className="block w-full pt-2 text-sm" /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
