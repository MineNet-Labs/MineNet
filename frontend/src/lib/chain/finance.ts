"use client";

// Lot finance on-chain (LotFinance): the company's lots, its loans and
// insurance covers, and the financiers and insurers it can ask.

import { useMe } from "@/components/chain/ChainUI";
import { useSubgraph } from "@/lib/subgraph";

export type FinLot = { id: string; mineralName: string | null; quantity: string; status: string; escrowLocked: boolean; frozen: boolean };
export type FinLoan = { id: string; lot: { id: string; mineralName: string | null }; lender: { id: string }; token: string; principal: string; amountDue: string; outstanding: string; repaid: string; term: string; dueDate: string | null; status: string; createdAt: string };
export type FinCover = { id: string; lot: { id: string; mineralName: string | null }; insurer: { id: string }; requestHash: string; policyHash: string | null; coverUntil: string | null; status: string; createdAt: string };
export type Provider = { id: string; organization: { id: string } | null };

type Data = { lots: FinLot[]; loans: FinLoan[]; covers: FinCover[]; financiers: Provider[]; insurers: Provider[] };

const QUERY = `query($org: String!) {
  lots(first: 300, where: { owner_: { organization: $org } }, orderBy: registeredAt, orderDirection: desc) { id mineralName quantity status escrowLocked frozen }
  loans(first: 300, where: { borrower_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) {
    id lot { id mineralName } lender { id } token principal amountDue outstanding repaid term dueDate status createdAt
  }
  covers(first: 300, where: { holder_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) {
    id lot { id mineralName } insurer { id } requestHash policyHash coverUntil status createdAt
  }
  financiers: accounts(first: 100, where: { roleNames_contains: ["FINANCIER"], suspended: false }) { id organization { id } }
  insurers: accounts(first: 100, where: { roleNames_contains: ["INSURER"], suspended: false }) { id organization { id } }
}`;

/** The connected company's lots, loans and covers, and the lenders and insurers on the network. */
export function useCompanyFinance() {
  const me = useMe();
  const org = me.orgId;
  const q = useSubgraph<Data>(["company-finance", org], QUERY, { org: org ?? "" }, { enabled: Boolean(org), refetchMs: 20_000 });
  const d = q.data;
  return {
    me,
    org,
    loading: me.isLoading || (Boolean(org) && q.isLoading),
    lots: d?.lots ?? [],
    loans: d?.loans ?? [],
    covers: d?.covers ?? [],
    financiers: (d?.financiers ?? []).filter((f) => f.organization?.id !== org),
    insurers: (d?.insurers ?? []).filter((f) => f.organization?.id !== org),
    refetch: q.refetch,
  };
}

/** A company lot with its site QC and inspections, for the inspections pages. */
export type InspLot = {
  id: string; mineralName: string | null; quantity: string; status: string; siteQc: string | null; site: { id: string; district: string } | null;
  inspections: { id: string; inspector: { id: string }; status: string; round: number; dueBy: string; assignedAt: string; closedAt: string | null; declineReasonHash: string | null }[];
};
/** Query for a company's lots with inspections; variables { org }. */
export const INSPECTION_LOTS_QUERY = `query($org: String!) { lots(first: 300, where: { owner_: { organization: $org } }, orderBy: registeredAt, orderDirection: desc) {
  id mineralName quantity status siteQc site { id district }
  inspections(orderBy: assignedAt, orderDirection: desc) { id inspector { id } status round dueBy assignedAt closedAt declineReasonHash }
} }`;
