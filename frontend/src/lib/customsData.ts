
import type { ExportDecl } from "./supplyData";

export type ExitPoint = "Kigali Int'l Airport cargo" | "Kigali dry port (Masaka)" | "Rusumo" | "Gatuna" | "Rusizi I";
export const EXIT_POINTS: ExitPoint[] = ["Kigali Int'l Airport cargo", "Kigali dry port (Masaka)", "Rusumo", "Gatuna", "Rusizi I"];

export type CustomsOfficer = { id: string; name: string; badge: string; station: ExitPoint };

/** Statutory papers checked by customs, with the issuing body. */
export type CertKind = "RMB export permit" | "ICGLR regional certificate" | "Assay certificate";
export type Cert = { kind: CertKind; number: string; issuer: string; issued: string; expires?: string; grade?: number; verified?: { by: string; at: number; ok: boolean } };

export type TagScan = { at: number; by: string; scanned: string[]; grossKg: number; netKg: number };
export type Hold = { kind: "Physical inspection" | "Customs hold" | "Seizure"; reason: string; at: number; by: string; result?: { passed: boolean; note: string; at: number } };

export type CustomsCase = {
  declId: string;
  /** Mine site the lot traces back to (company site id), or an outside origin. */
  siteId: string;
  exitPoint: ExitPoint;
  bags: number;
  tags: string[];
  /** Declared gross weight (bags + packaging); net is the declaration's quantity. */
  grossKg: number;
  tagScan?: TagScan;
  certs: Cert[];
  /** RRA customs declaration (ASYCUDA) and valuation. */
  rra: { declNo: string; receipt?: string; receiptAt?: number };
  hold?: Hold;
  release?: { at: number; by: string; txHash: string };
  exit?: { at: number; by: string; seal: string; transportDoc: string; carrier: string; vehicle: string; txHash: string };
  requested?: { docs: string[]; note: string; at: number };
};

export type CustomsAction = "Under review" | "Documents requested" | "Physical inspection" | "Inspection passed" | "Inspection failed" | "Customs hold" | "Seizure" | "Hold released" | "Certificate verified" | "Tags scanned" | "Receipt verified" | "Export cleared" | "Border exit";
export type CustomsLog = { id: string; at: number; action: CustomsAction; declId: string; lotId: string; by: string; note: string; txHash: string };

export const CUSTOMS_AUDIENCE = "customs";
/** Reference metal value per kg (USD) used for RRA valuation in the demo. */
export const VALUATION_USD: Record<string, number> = { Gold: 62000, Coltan: 45, Tantalum: 160, Tin: 26, Cassiterite: 18, Wolframite: 22 };
/** Declared value below this share of the valuation is flagged as under-valued. */
export const UNDERVALUE = 0.9;

/** Declarations exported from the company's own lots, added to the supply portal's list. */
export const customsDeclarations: ExportDecl[] = [];

export const customsSeed = {
  /** The signed-in customs officer seat. */
  customsOfficers: [{ id: "RRA-CO-001", name: "Customs officer", badge: "", station: "Kigali Int'l Airport cargo" }] as CustomsOfficer[],
  customsSessionId: "RRA-CO-001",

  customsCases: [] as CustomsCase[],

  customsLog: [] as CustomsLog[],
};
