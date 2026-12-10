"use client";

import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/regulator/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { DocumentRegistry } from "@/components/chain/DocumentRegistry";

export default function RegulatorDocumentsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Documents" subtitle="Every file companies, inspectors, carriers and buyers have stored on MineNet. Open any of them in place: each is fetched from IPFS, checked against its hash and decrypted for you, and every opening is logged." />
      <ChainGate what="read documents">
        <DocumentRegistry />
      </ChainGate>
    </>
  );
}
