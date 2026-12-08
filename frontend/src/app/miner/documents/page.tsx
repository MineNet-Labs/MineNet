"use client";

import Link from "next/link";
import { useState } from "react";
import { IconFileCheck, IconUpload } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatCard } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { AnchorDocModal } from "@/components/chain/AnchorDocModal";
import { HrGate } from "@/components/chain/HrShell";
import { fmtDateTime, humanize, shortHex, txUrl, useSubgraph } from "@/lib/subgraph";

type Doc = { id: string; lot: { id: string; mineralName: string | null }; actor: string; dataHash: string; timestamp: string; transactionHash: string };
const QUERY = `query($org: String!) { lots(first: 300, where: { owner_: { organization: $org } }) {
  id mineralName history(where: { eventName: "DOCUMENT" }, orderBy: index, orderDirection: desc) { id actor dataHash timestamp transactionHash }
} }`;

/** Documents anchored on the company's lot passports (LotPassport.anchorDocument): files on IPFS, fingerprints on-chain. */
export default function DocumentsPage() {
  return (
    <>
      <PageHeader title="Documents" subtitle="Certificates, permits and customs papers anchored on your lots' passports. Each file sits on IPFS; its fingerprint on-chain proves it was never changed." />
      <HrGate what="manage documents">{(hr) => <Docs org={hr.org!} />}</HrGate>
    </>
  );
}

function Docs({ org }: { org: string }) {
  const [adding, setAdding] = useState(false);
  const { data, refetch } = useSubgraph<{ lots: { id: string; mineralName: string | null; history: Omit<Doc, "lot">[] }[] }>(["lot-docs", org], QUERY, { org }, { refetchMs: 20_000 });
  const docs: Doc[] = (data?.lots ?? []).flatMap((l) => l.history.map((h) => ({ ...h, lot: { id: l.id, mineralName: l.mineralName } }))).sort((a, b) => Number(b.timestamp) - Number(a.timestamp));

  return (
    <>
      <div className="flex justify-end"><PrimaryButton icon={IconUpload} onClick={() => setAdding(true)}>Add a document</PrimaryButton></div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <StatCard deltaDir="none" icon={IconFileCheck} tone="green" label="Documents anchored" value={docs.length} delta="" note="on lot passports" />
        <StatCard deltaDir="none" icon={IconFileCheck} tone="violet" label="Lots with documents" value={new Set(docs.map((d) => d.lot.id)).size} delta="" note={`of ${data?.lots.length ?? 0} lots`} />
      </div>
      <Card className="overflow-x-auto px-2 py-4">
        {!data ? <p className="px-3 text-sm text-ink/60">Reading your documents…</p> : docs.length === 0 ? <Empty>No documents anchored yet.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Lot", "Files", "Fingerprint", "Added by", "When", "Tx"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3"><Link href={`/miner/mineral-lots/${d.lot.id}`} className="font-medium hover:underline">Lot #{d.lot.id}</Link> {humanize(d.lot.mineralName)}</td>
                  <td className="px-3"><EvidenceFiles anchor={d.dataHash} compact /></td>
                  <td className="px-3 font-mono text-xs">{shortHex(d.dataHash)}</td>
                  <td className="px-3 font-mono text-xs">{shortHex(d.actor)}</td>
                  <td className="px-3">{fmtDateTime(d.timestamp)}</td>
                  <td className="px-3"><a href={txUrl(d.transactionHash)} target="_blank" rel="noopener noreferrer" className="text-xs text-[#1F5B3A] underline">Basescan</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <p className="text-xs text-ink/50">Company-wide papers that belong to no lot (tax clearance, registration) are held by RMB with your licence; send them to the regulator.</p>
      {adding && <AnchorDocModal onClose={() => (setAdding(false), void refetch())} />}
    </>
  );
}
