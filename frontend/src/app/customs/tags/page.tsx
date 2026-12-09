"use client";

import { useState } from "react";
import { Card, Empty, Field, PageHeader, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { OrgGate } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { CRUMB } from "@/components/customs/common";
import { C, id } from "@/lib/chain/contracts";
import { fmtDateTime, useSubgraph } from "@/lib/subgraph";
import { zeroHash, type Address } from "viem";

const RESULTS = ["Match", "OCR mismatch", "Void tag", "Unknown tag"];

/** Tag scans on-chain (LotTagRegistry.recordScan): an OCR mismatch or a void tag flags the lot automatically. */
export default function CustomsTagsPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Tag scans" subtitle="Scan the lot tag at the post and compare the printed record. A mismatch or a voided tag flags the lot on its passport straight away. Needs the SCAN_TAG permission." />
      <OrgGate what="scan tags">{(me) => <Scans me={me.address} />}</OrgGate>
    </div>
  );
}

function Scans({ me }: { me: Address }) {
  const { send, read, busy } = useChain();
  const [verified, setVerified] = useState<string | null>(null);
  const { data, refetch } = useSubgraph<{ tagScanneds: { id: string; tokenId: string; result: number; blockTimestamp: string }[] }>(
    ["tag-scans", me],
    `query($me: Bytes!) { tagScanneds(first: 100, where: { scanner: $me }, orderBy: blockTimestamp, orderDirection: desc) { id tokenId result blockTimestamp } }`,
    { me: me.toLowerCase() },
    { refetchMs: 20_000 },
  );
  return (
    <>
      <Card className="p-5">
        <form id="scan-form" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
          const v = formValues(e);
          const tagHash = id(v.tag.trim());
          void (async () => {
            const [tokenId, active, frozen] = await read<[bigint, boolean, boolean]>({ ...C.tags, functionName: "verifyTag", args: [tagHash] });
            setVerified(tokenId ? `Tag belongs to lot #${tokenId}${active ? "" : " (voided)"}${frozen ? ", lot frozen" : ""}` : "Unknown tag");
            await send("Record tag scan", { ...C.tags, functionName: "recordScan", args: [tagHash, v.ocr ? id(v.ocr) : zeroHash, v.match === "yes", v.location ? id(v.location) : zeroHash] });
            void refetch();
          })().catch(() => toast("Scan not recorded", "error"));
        }}>
          <Field label="Tag code"><input name="tag" required className={inputClass} placeholder="ITSCI 004512" /></Field>
          <Field label="Location"><input name="location" className={inputClass} placeholder="Rusizi border post" /></Field>
          <Field label="What the OCR read (optional)"><input name="ocr" className={inputClass} /></Field>
          <Field label="Does it match the lot record?"><Select name="match" defaultValue="yes"><option value="yes">Yes</option><option value="no">No, mismatch</option></Select></Field>
          <div className="sm:col-span-2 flex items-center justify-between gap-3"><span className="text-sm text-ink/70">{verified}</span><SubmitButton form="scan-form">{busy ? "Waiting for wallet…" : "Sign scan"}</SubmitButton></div>
        </form>
      </Card>
      <Card className="overflow-x-auto px-2 py-4">
        <p className="px-3 pb-3 font-semibold">Your scans</p>
        {!data ? <p className="px-3 text-sm text-ink/60">Reading…</p> : data.tagScanneds.length === 0 ? <Empty>No scans yet.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Lot", "Result", "When"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.tagScanneds.map((s) => (
                <tr key={s.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3">{s.tokenId === "0" ? "—" : `Lot #${s.tokenId}`}</td>
                  <td className="px-3"><StatusBadge tone={s.result === 0 ? "success" : "danger"}>{RESULTS[s.result] ?? `Result ${s.result}`}</StatusBadge></td>
                  <td className="px-3">{fmtDateTime(s.blockTimestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
