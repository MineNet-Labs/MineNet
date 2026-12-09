"use client";

import { PageHeader } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { SupplyAgreements } from "@/components/chain/SupplyAgreements";
import type { Address } from "viem";

/** Supply agreements on-chain (B2B): terms anchored on IPFS, both companies sign, deliveries paid from escrow. */
export default function ContractsPage() {
  return (
    <>
      <PageHeader title="Supply agreements" subtitle="Long-term supply contracts with buyers and refineries, on-chain: each version of the terms is signed by both companies, deliveries are paid from escrow and every step is signed by your wallet." />
      <HrGate what="manage supply agreements">{(hr) => <SupplyAgreements org={hr.org!} me={hr.me.address as Address | undefined} />}</HrGate>
    </>
  );
}
