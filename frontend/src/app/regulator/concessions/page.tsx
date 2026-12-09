"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/regulator/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { SiteDesk } from "@/components/chain/RegulatorDesk";

/** Every licensed site on-chain (MineSiteRegistry), with validation, ceilings, suspension and revocation. */
export default function ConcessionsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Mining Concessions & Sites" subtitle="Legal standing of every registered site: conflict-risk validation, extraction against the licensed ceiling, suspension and concession revocation, all signed on Base Sepolia." />
      <ChainGate what="act as a regulator">
        <SiteDesk
          title="Registered sites"
          empty="No site is registered yet. Companies register sites inside a concession you grant under Licensing on-chain."
          actions={["validate", "ceiling", "suspend", "revoke"]}
          note={<>Register companies, issue licences and grant concessions under <Link href="/regulator/onchain" className="underline">Licensing on-chain</Link>. Safety re-inspections and lifting suspensions are under Field Inspections and Remediation.</>}
        />
      </ChainGate>
    </>
  );
}
