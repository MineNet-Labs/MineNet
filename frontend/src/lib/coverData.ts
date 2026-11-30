// Insurance cover seed and types (kept free of store imports so data.ts can load it).

/** The insurer holding the company's group worker and transit cover (demo: Isange). */
export const GROUP_INSURER = "isange";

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
  workerCovers: [
    ...["WRK-0021", "WRK-0022", "WRK-0023", "WRK-0024", "WRK-0026", "WRK-0027", "WRK-0028", "WRK-0029", "WRK-0030", "WRK-0031", "WRK-0033", "WRK-0034", "WRK-0035"].map((workerId) => ({ workerId, insurerId: GROUP_INSURER, status: "Active" as const, requested: "Jul 01, 2025", activated: "Jul 02, 2025" })),
    // Offboarded workers whose cover already ended.
    ...["WRK-0025", "WRK-0032", "WRK-0036"].map((workerId) => ({ workerId, insurerId: GROUP_INSURER, status: "Ended" as const, requested: "Jun 01, 2025", activated: "Jun 02, 2025", endsOn: "Oct 31, 2025" })),
  ] as WorkerCover[],
  /** Headcount the company declared to the insurer per site (premiums are billed on the verified roster). */
  coverDeclarations: { kigali: 3, ruhango: 3, nyabihu: 2, musanze: 1, gatumba: 2, kamonyi: 1, rulindo: 1 } as Record<string, number>,
  incidentClaims: [] as IncidentClaim[],
  premiumInvoices: [] as PremiumInvoice[],
};

