"use client";

import { useState } from "react";
import { IconCertificate, IconMapPin } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, StatusBadge, type BadgeTone } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

type Licence = { id: string; licenceTypeName: string; authority: string; validFrom: string; validUntil: string; docHash: string; status: string; issuedAt: string; concessions: { id: string; revoked: boolean; docHash: string; grantedAt: string; sites: { id: string; district: string }[] }[] };
const QUERY = `query($org: String!) { licences(first: 50, where: { organization: $org }, orderBy: issuedAt, orderDirection: desc) {
  id licenceTypeName authority validFrom validUntil docHash status issuedAt concessions { id revoked docHash grantedAt sites { id district } }
} }`;
const tone: Record<string, BadgeTone> = { ACTIVE: "success", SUSPENDED: "pending", REVOKED: "danger", EXPIRED: "danger" };

/** The company's licences and concessions as RMB recorded them on-chain (LicenceRegistry). Only RMB issues or renews them. */
export default function LicencePage() {
  return (
    <>
      <PageHeader title="Licence" subtitle="Your licences and concessions as RMB recorded them on-chain. Lots can only be registered while a licence is valid. Renewals are signed by RMB: send them your renewal file." />
      <HrGate what="see your licence">{(hr) => <Licences org={hr.org!} />}</HrGate>
    </>
  );
}

function Licences({ org }: { org: string }) {
  const { data } = useSubgraph<{ licences: Licence[] }>(["licences", org], QUERY, { org }, { refetchMs: 60_000 });
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  if (!data) return <p className="text-sm text-ink/60">Reading your licences…</p>;
  if (!data.licences.length) return <Empty>RMB has not issued a licence to your company on-chain yet.</Empty>;
  return (
    <>
      {data.licences.map((l) => {
        const days = Math.ceil((Number(l.validUntil) - now) / 86_400);
        return (
          <Card key={l.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <CardTitle icon={IconCertificate}>{humanize(l.licenceTypeName)} · #{l.id}</CardTitle>
              <StatusBadge tone={tone[l.status] ?? "neutral"}>{humanize(l.status)}</StatusBadge>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
              <p><span className="block text-xs text-ink/60">Valid from</span>{fmtTime(l.validFrom)}</p>
              <p><span className="block text-xs text-ink/60">Valid until</span>{fmtTime(l.validUntil)}{l.status === "ACTIVE" && days <= 60 && <span className="block text-xs text-accent">{days > 0 ? `${days} days left` : "expired"}</span>}</p>
              <p><span className="block text-xs text-ink/60">Issued</span>{fmtTime(l.issuedAt)}</p>
              <div><span className="block text-xs text-ink/60">Licence document</span><EvidenceFiles anchor={l.docHash} compact /></div>
            </div>
            {l.concessions.length > 0 && (
              <ul className="mt-4 divide-y divide-gray-100 border-t border-gray-100 text-sm">
                {l.concessions.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                    <span className="flex items-center gap-2"><IconMapPin className="size-4 text-[#1F5B3A]" /> Concession #{c.id} · granted {fmtTime(c.grantedAt)} · {c.sites.length ? c.sites.map((s) => `site #${s.id} (${s.district})`).join(", ") : "no site yet"}</span>
                    <span className="flex items-center gap-3"><EvidenceFiles anchor={c.docHash} compact />{c.revoked && <StatusBadge tone="danger">Revoked</StatusBadge>}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </>
  );
}
