"use client";

import { useState } from "react";
import { IconCertificate, IconCircleCheck, IconCircleX, IconShieldSearch } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, StatusBadge, toast } from "@/components/ui";
import { KpiTile } from "@/components/ui/RoleCards";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, StageBadge, siteNameOf, useCustoms } from "@/components/customs/common";
import { fmtKg } from "@/lib/data";
import { isExpired, verifyCert, type CertKind } from "@/lib/customs";

const KINDS: CertKind[] = ["RMB export permit", "ICGLR regional certificate", "Assay certificate"];
const PURPOSE: Record<CertKind, string> = {
  "RMB export permit": "Authorises this exporter to export this lot (RMB).",
  "ICGLR regional certificate": "Conflict-free origin under the ICGLR Regional Certification Mechanism.",
  "Assay certificate": "Official lab grade (Sn, Ta, W, Au) used for royalty and valuation.",
};

/** RMB export permit, ICGLR certificate and assay, checked against the certificate registry before the border. */
export default function CertificatesPage() {
  const { state, rows } = useCustoms();
  const [tab, setTab] = useState("open");
  const list = rows.filter((r) => r.c && (tab === "open" ? !["Cleared", "Exported"].includes(r.stage) : ["Cleared", "Exported"].includes(r.stage)));
  const all = rows.filter((r) => r.c && !["Cleared", "Exported"].includes(r.stage)).flatMap((r) => r.c!.certs);
  const expired = all.filter((c) => isExpired(c.expires)).length;
  const unverified = all.filter((c) => !c.verified).length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Regulatory & Origin Certificates" subtitle="Mandatory export authorisations before goods cross the border. The contract will not accept a customs declaration unless the required certificates are valid in CertificateRegistry." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <KpiTile icon={IconCertificate} label="Certificates to check" value={all.length} hint="On open consignments" />
        <KpiTile icon={IconShieldSearch} label="Not yet verified" value={unverified} hint="Against the registry" />
        <KpiTile icon={IconCircleX} label="Expired" value={expired} hint={expired ? "Blocks clearance" : "None"} alert={expired > 0} />
      </div>

      <Card className="pt-5">
        <div className="border-b border-gray-200 px-5"><Tabs items={[{ key: "open", label: "Open consignments" }, { key: "done", label: "Cleared & exported" }]} value={tab} onChange={setTab} /></div>
        {list.length === 0 ? <Empty>No consignments here.</Empty> : (
          <ul className="divide-y divide-gray-100">
            {list.map(({ d, c, stage }) => (
              <li key={d.id} className="px-5 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-medium">{d.id} · {d.mineral} · {fmtKg(d.qtyKg)} <span className="font-normal text-ink/60">from {siteNameOf(state.sites, c!.siteId)} to {d.destination}</span></p>
                  <StageBadge stage={stage} />
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {KINDS.map((k) => {
                    const cert = c!.certs.find((x) => x.kind === k);
                    const exp = cert && isExpired(cert.expires);
                    return (
                      <div key={k} className={`rounded-2xl border p-4 ${!cert || exp ? "border-danger/30 bg-danger-soft/40" : cert.verified?.ok ? "border-[#1F5B3A]/25 bg-primary-soft/40" : "border-gray-200"}`}>
                        <CardTitle icon={cert && !exp ? IconCircleCheck : IconCircleX} iconClass={cert && !exp ? "text-[#1F6B3A]" : "text-danger"}><span className="text-[15px]">{k}</span></CardTitle>
                        <p className="mt-1 text-xs text-ink/60">{PURPOSE[k]}</p>
                        {cert ? (
                          <dl className="mt-3 space-y-1 text-sm">
                            <div className="flex justify-between gap-2"><dt className="text-ink/60">Number</dt><dd className="font-mono text-xs">{cert.number}</dd></div>
                            <div className="flex justify-between gap-2"><dt className="text-ink/60">Issued</dt><dd>{cert.issued}</dd></div>
                            {cert.expires && <div className="flex justify-between gap-2"><dt className="text-ink/60">Valid until</dt><dd className={exp ? "font-medium text-danger" : ""}>{cert.expires}{exp ? " (expired)" : ""}</dd></div>}
                            {cert.grade && <div className="flex justify-between gap-2"><dt className="text-ink/60">Grade</dt><dd>{cert.grade}%</dd></div>}
                          </dl>
                        ) : (
                          <p className="mt-3 text-sm text-danger">Not provided.</p>
                        )}
                        {cert && (
                          <div className="mt-3">
                            {cert.verified ? (
                              <StatusBadge tone={cert.verified.ok ? "success" : "danger"}>{cert.verified.ok ? "Verified in registry" : "Registry: not valid"}</StatusBadge>
                            ) : (
                              !["Cleared", "Exported"].includes(stage) && (
                                <button onClick={() => { const ok = verifyCert(d.id, k); toast(ok ? `${cert.number} is valid` : `${cert.number} is not valid`, ok ? "success" : "error"); }} className="rounded-full border border-gray-200 px-4 py-1.5 text-sm font-medium hover:bg-white">Verify against registry</button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
