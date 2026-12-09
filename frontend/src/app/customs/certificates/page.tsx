"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/customs/common";
import { C, id } from "@/lib/chain/contracts";
import { fmtTime, humanize, useSubgraph } from "@/lib/subgraph";
import { useReadContract } from "wagmi";

const KNOWN = ["ICGLR_CERTIFICATE", "EXPORT_PERMIT", "ROYALTY_RECEIPT", "ASSAY_CERTIFICATE"];
type Cert = { id: string; certType: string; certTypeName: string; expiresAt: string; revoked: boolean; docHash: string; issuer: { id: string } };

/** Certificate check: the certificates customs requires, against what each lot in customs holds on-chain. */
export default function CustomsCertificatesPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Certificates" subtitle="Declaring a lot needs every certificate customs requires, valid and unrevoked on-chain. RMB and inspectors issue them; here you check them before you declare." />
      <OrgGate what="check certificates">{() => <Body />}</OrgGate>
    </div>
  );
}

function Body() {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const required = useReadContract({ ...C.supplyChain, functionName: "customsRequiredCerts" });
  const req = (required.data as `0x${string}`[] | undefined) ?? [];
  const name = (h: string) => KNOWN.find((k) => id(k) === h.toLowerCase()) ?? h.slice(0, 10);
  const { data } = useSubgraph<{ lots: { id: string; mineralName: string | null; customsStatus: string; certificates: Cert[] }[] }>(
    ["customs-certs"],
    `query { lots(first: 300, where: { customsStatus_in: ["NONE", "DECLARED", "RELEASED"], status: "INSPECTED" }, orderBy: updatedAt, orderDirection: desc) { id mineralName customsStatus certificates { id certType certTypeName expiresAt revoked docHash issuer { id } } } }`,
    {},
    { refetchMs: 30_000 },
  );
  const valid = (c: Cert) => !c.revoked && Number(c.expiresAt) > now;
  return (
    <>
      <Card className="p-5 text-sm">Required for declaration: {required.isLoading ? "reading…" : req.length ? req.map((h) => <StatusBadge key={h} tone="info">{humanize(name(h))}</StatusBadge>) : "none configured"}</Card>
      <Card className="overflow-x-auto px-2 py-4">
        {!data ? <p className="px-3 text-sm text-ink/60">Reading lots…</p> : data.lots.length === 0 ? <Empty>No inspected lots heading for customs.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Lot", "Customs", "Required", "Certificates"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.lots.map((l) => {
                const missing = req.filter((h) => !l.certificates.some((c) => c.certType.toLowerCase() === h.toLowerCase() && valid(c)));
                return (
                  <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/explorer/lot/${l.id}`} className="hover:underline">Lot #{l.id}</Link><span className="block text-xs font-normal text-ink/60">{humanize(l.mineralName)}</span></td>
                    <td className="px-3">{humanize(l.customsStatus)}</td>
                    <td className="px-3">{missing.length ? <StatusBadge tone="danger">Missing {missing.map((h) => humanize(name(h))).join(", ")}</StatusBadge> : <StatusBadge tone="success">Complete</StatusBadge>}</td>
                    <td className="px-3">
                      {l.certificates.length === 0 ? "—" : (
                        <ul className="grid gap-1">
                          {l.certificates.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-2">{humanize(c.certTypeName)} · until {fmtTime(c.expiresAt)} <StatusBadge tone={valid(c) ? "success" : "danger"}>{c.revoked ? "Revoked" : valid(c) ? "Valid" : "Expired"}</StatusBadge><EvidenceFiles anchor={c.docHash} compact /></li>)}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
