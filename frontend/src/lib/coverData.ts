// Insurance cover seed and types (kept free of store imports so data.ts can load it).

/** The insurer seat holding the company's group worker and transit cover. */
export const GROUP_INSURER = "insurer";

export type CoverStatus = "Requested" | "Active" | "Declined" | "Ending" | "Ended";
export type WorkerCover = { workerId: string; insurerId: string; status: CoverStatus; requested: string; activated?: string; endsOn?: string; note?: string };

export type IncidentClaimStatus = "Under review" | "Approved" | "Rejected";
export type IncidentClaim = {
  id: string;
  source: "Safety" | "Transit";
  /** Site incident (INC-…) or transport incident (INC-T-…). */
  incidentId: string;
  insurerId: string;
  opened: string;
  status: IncidentClaimStatus;
  amount?: number;
  currency: "RWF" | "USD";
  note?: string;
};

export type PremiumInvoice = { id: string; insurerId: string; month: string; workers: number; workerPremiumRwf: number; transits: number; transitPremiumUsd: number; lotPremiumUsd: number; issued: string; status: "Issued" | "Paid"; paid?: string };

/** Seed: most of the workforce is covered; the two newest hires are still waiting. */
export const coverSeed = {
  workerCovers: [] as WorkerCover[],
  /** Headcount the company declared to the insurer per site (premiums are billed on the verified roster). */
  coverDeclarations: {} as Record<string, number>,
  incidentClaims: [] as IncidentClaim[],
  premiumInvoices: [] as PremiumInvoice[],
};

