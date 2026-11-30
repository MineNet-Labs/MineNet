"use client";

import { useState } from "react";
import { IconCertificate, IconDownload, IconUpload } from "@tabler/icons-react";
import { CancelButton, Card, Field, Modal, PageHeader, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { CRUMB, StatusBadge, TH, docTone, permHint, useCan } from "@/components/warehouse/common";
import { downloadFile } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { WH_NAME, attempt, daysUntil, docState, renewDoc, type WhDoc } from "@/lib/warehouse";

export default function DocumentsPage() {
  const s = useStore((x) => x);
  const canDocs = useCan("documents");
  const [renew, setRenew] = useState<WhDoc | null>(null);
  const [file, setFile] = useState<File | null>(null);
  return (
    <>
      <PageHeader crumb={CRUMB} title="Documents & Licences" subtitle="Reminders go out 60, 30 and 7 days before expiry. An expired bonded storage licence blocks receiving." />
      <Card className="px-2 pt-3 pb-3">
        <table className="w-full text-left text-sm">
          <TH cols={["Document", "Number", "Issuer", "Expires", "Status", ""]} />
          <tbody>
            {s.whDocs.map((d) => {
              const left = daysUntil(d.expires);
              return (
                <tr key={d.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3"><span className="flex items-center gap-2 font-medium"><IconCertificate className="size-5 text-[#1F5B3A]" />{d.name}</span>{d.blocksReceiving && <span className="block pl-7 text-xs text-ink/55">Required to receive goods</span>}</td>
                  <td className="px-3 font-mono text-xs">{d.number}</td>
                  <td className="px-3">{d.issuer}</td>
                  <td className="px-3">{d.expires}<span className="block text-xs text-ink/55">{left < 0 ? `${-left} days ago` : `in ${left} days`}</span></td>
                  <td className="px-3"><StatusBadge tone={docTone(d.expires)}>{docState(d.expires)}</StatusBadge></td>
                  <td className="px-3 text-right whitespace-nowrap">
                    <button aria-label={`Download ${d.name}`} onClick={() => downloadFile(d.file.replace(/\.pdf$/, ".txt"), [d.name.toUpperCase(), "", `Holder: ${WH_NAME}`, `Number: ${d.number}`, `Issuer: ${d.issuer}`, `Expires: ${d.expires}`].join("\n"))} className="mr-2 inline-grid size-9 place-items-center rounded-full hover:bg-page"><IconDownload className="size-5" /></button>
                    <button disabled={!canDocs} title={!canDocs ? permHint("documents") : undefined} onClick={() => (setFile(null), setRenew(d))} className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-4 py-2 hover:border-[#1F5B3A] disabled:opacity-50"><IconUpload className="size-4" /> Upload renewal</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {renew && (
        <Modal title={`Renew ${renew.name}`} subtitle={`Current expiry: ${renew.expires}`} onClose={() => setRenew(null)} footer={<><CancelButton onClick={() => setRenew(null)} /><SubmitButton form="renew">Save renewal</SubmitButton></>}>
          <form id="renew" className="grid gap-4" onSubmit={(e) => {
            const v = formValues(e);
            if (!file) return toast("Upload the renewed document", "error");
            const label = new Date(v.expires).toLocaleString("en-US", { month: "short", day: "2-digit", year: "numeric" });
            const err = attempt(() => renewDoc(renew.id, label, file.name));
            if (err) return toast(err, "error");
            toast(`${renew.name} renewed`);
            setRenew(null);
          }}>
            <Field label="Renewed document (PDF or image)"><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full pt-1 text-sm" /></Field>
            <Field label="New expiry date"><input name="expires" type="date" required className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
