"use client";

import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/compliance/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { DocumentRegistry } from "@/components/chain/DocumentRegistry";

export default function DocumentsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Documents" subtitle="Every file companies, inspectors, carriers and buyers have stored on MineNet: lot registrations and photos, QC reports, custody records, licences. Each opens in place, fetched from IPFS, checked against its hash and decrypted; every opening is logged." />
      <ChainGate what="read documents">
        <DocumentRegistry />
      </ChainGate>
    </>
  );
}
