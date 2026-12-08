"use client";

import { PageHeader } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { LotDocuments } from "@/components/chain/LotDocuments";

/** Documents anchored on the company's lot passports (LotPassport.anchorDocument): files on IPFS, fingerprints on-chain. */
export default function DocumentsPage() {
  return (
    <>
      <PageHeader title="Documents" subtitle="Certificates, permits and customs papers anchored on your lots' passports. Each file sits on IPFS; its fingerprint on-chain proves it was never changed." />
      <HrGate what="manage documents">{(hr) => <LotDocuments org={hr.org!} />}</HrGate>
    </>
  );
}
