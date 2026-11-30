// Customs (RRA Customs Services, via the Rwanda Electronic Single Window): sample data.
// Customs works on the exporters' declarations (`declarations`, shared with the
// supply portal) and keeps its own case file per declaration: origin, bags and
// tags, certificates, RRA valuation, holds, release and border exit.
// Times are relative to when the demo loads.

import { simHash } from "./chain";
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

const H = 3_600_000;
const NOW = Date.now();
const ago = (h: number) => NOW - h * H;
const DAY = (d: number) => new Date(NOW + d * 24 * H).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
const tx = (ref: string, at: number) => simHash(`rra|${ref}|${at}`);
const tags = (prefix: string, from: number, n: number) => Array.from({ length: n }, (_, i) => `${prefix}-${from + i}`);
const ALL_DOCS = { "Commercial invoice": "invoice.pdf", "Packing list": "packing-list.pdf", "Certificate of origin": "origin.pdf", "ICGLR regional certificate": "icglr.pdf", "Assay certificate": "assay.pdf", "RMB export permit": "rmb-permit.pdf" };

const KAYITARE = "Aimable Kayitare";
const certs = (n: string, grade: number, permitDays = 120, icglrDays = 90): Cert[] => [
  { kind: "RMB export permit", number: `RMB/EXP/${n}`, issuer: "Rwanda Mines, Petroleum & Gas Board", issued: DAY(-10), expires: DAY(permitDays) },
  { kind: "ICGLR regional certificate", number: `RW-ICGLR-${n}`, issuer: "ICGLR Regional Certification Mechanism (RMB)", issued: DAY(-9), expires: DAY(icglrDays) },
  { kind: "Assay certificate", number: `ASY-${n}`, issuer: "RMB laboratory, Kigali", issued: DAY(-12), grade },
];

/** Declarations exported from the company's own lots, added to the supply portal's list. */
export const customsDeclarations: ExportDecl[] = [
  { id: "EXP-2026-00084", lotId: "LOT-00122", mineral: "Tantalum", qtyKg: 200, destination: "Hamburg, DE", status: "Under Review", submitted: DAY(-2), buyer: "H.C. Starck Tantalum", valueUsd: 31800, royaltyPaid: false, docs: { ...ALL_DOCS } },
  { id: "EXP-2026-00083", lotId: "LOT-00120", mineral: "Cassiterite", qtyKg: 1762, destination: "Penang, MY", status: "Submitted", submitted: DAY(-1), buyer: "Malaysia Smelting Corporation", valueUsd: 31716, royaltyPaid: true, docs: { ...ALL_DOCS } },
  { id: "EXP-2026-00082", lotId: "LOT-00126", mineral: "Coltan", qtyKg: 251, destination: "Ningxia, CN", status: "Submitted", submitted: DAY(0), buyer: "Ningxia Orient Tantalum", valueUsd: 8900, royaltyPaid: true, docs: { ...ALL_DOCS } },
];

export const customsSeed = {
  customsOfficers: [
    { id: "RRA-CO-118", name: KAYITARE, badge: "RRA/CUS/118", station: "Kigali dry port (Masaka)" },
    { id: "RRA-CO-204", name: "Solange Mukeshimana", badge: "RRA/CUS/204", station: "Rusizi I" },
  ] as CustomsOfficer[],
  customsSessionId: "RRA-CO-118",

  customsCases: [
    { declId: "EXP-2026-00084", siteId: "nyabihu", exitPoint: "Kigali Int'l Airport cargo", bags: 4, tags: tags("ITSCI-NB", 19300, 4), grossKg: 204.4, certs: certs("2026-0884", 93.7), rra: { declNo: "C 2026 004533" } },
    { declId: "EXP-2026-00083", siteId: "gatumba", exitPoint: "Kigali dry port (Masaka)", bags: 36, tags: tags("ITSCI-GT", 47100, 36), grossKg: 1798.1, certs: certs("2026-0883", 68.4), rra: { declNo: "C 2026 004529", receipt: "RRA-RCPT-77120", receiptAt: ago(20) } },
    { declId: "EXP-2026-00082", siteId: "musanze", exitPoint: "Kigali dry port (Masaka)", bags: 6, tags: tags("ITSCI-MS", 31740, 6), grossKg: 256, certs: certs("2026-0882", 28.6, 60, -3), rra: { declNo: "C 2026 004541", receipt: "RRA-RCPT-77188", receiptAt: ago(4) } },
    { declId: "EXP-2026-00080", siteId: "musanze", exitPoint: "Kigali Int'l Airport cargo", bags: 16, tags: tags("ITSCI-MS", 30100, 16), grossKg: 816.5, certs: certs("2026-0880", 31.9), rra: { declNo: "C 2026 004410" }, hold: { kind: "Physical inspection", reason: "Random selection (risk channel: red). Open 4 of 16 drums.", at: ago(30), by: KAYITARE } },
    { declId: "EXP-2026-00079", siteId: "nyabihu", exitPoint: "Kigali Int'l Airport cargo", bags: 12, tags: tags("ITSCI-NB", 18800, 12), grossKg: 612.2, certs: certs("2026-0879", 92.4), rra: { declNo: "C 2026 004402" } },
    { declId: "EXP-2026-00078", siteId: "rulindo", exitPoint: "Rusumo", bags: 20, tags: tags("ITSCI-RL", 9100, 20), grossKg: 1020.5, certs: certs("2026-0878", 71.2), rra: { declNo: "C 2026 004380", receipt: "RRA-RCPT-76902", receiptAt: ago(200) }, tagScan: { at: ago(60), by: KAYITARE, scanned: tags("ITSCI-RL", 9100, 20), grossKg: 1020.1, netKg: 999.6 }, release: { at: ago(48), by: KAYITARE, txHash: tx("EXP-2026-00078-rel", ago(48)) } },
    { declId: "EXP-2026-00081", siteId: "kigali", exitPoint: "Kigali Int'l Airport cargo", bags: 24, tags: tags("ITSCI-KG", 5200, 24), grossKg: 486, certs: certs("2026-0881", 98.2), rra: { declNo: "C 2026 004355", receipt: "RRA-RCPT-76800", receiptAt: ago(300) }, tagScan: { at: ago(160), by: KAYITARE, scanned: tags("ITSCI-KG", 5200, 24), grossKg: 485.8, netKg: 479.9 }, release: { at: ago(150), by: KAYITARE, txHash: tx("EXP-2026-00081-rel", ago(150)) }, exit: { at: ago(140), by: KAYITARE, seal: "RRA-SL-220871", transportDoc: "AWB 176-44120985", carrier: "Emirates SkyCargo", vehicle: "EK 9763", txHash: tx("EXP-2026-00081-exit", ago(140)) } },
    { declId: "EXP-2026-00076", siteId: "gatumba", exitPoint: "Rusizi I", bags: 18, tags: tags("ITSCI-GT", 46200, 18), grossKg: 918, certs: certs("2026-0876", 70.1), rra: { declNo: "C 2026 004340" }, requested: { docs: ["Certificate of origin"], note: "Certificate of origin names a different consignee than the invoice.", at: ago(260) } },
  ] as CustomsCase[],

  customsLog: [
    { id: "CLG-0031", at: ago(30), action: "Physical inspection", declId: "EXP-2026-00080", lotId: "LOT-2026-00470", by: KAYITARE, note: "Risk channel red: open 4 of 16 drums.", txHash: tx("EXP-2026-00080-pi", ago(30)) },
    { id: "CLG-0029", at: ago(48), action: "Export cleared", declId: "EXP-2026-00078", lotId: "LOT-2026-00486", by: KAYITARE, note: "CustomsReleased: tags, weight, permit, ICGLR and royalty verified.", txHash: tx("EXP-2026-00078-rel", ago(48)) },
    { id: "CLG-0026", at: ago(140), action: "Border exit", declId: "EXP-2026-00081", lotId: "LOT-2026-00481", by: KAYITARE, note: "AWB 176-44120985 · Emirates SkyCargo EK 9763 · seal RRA-SL-220871.", txHash: tx("EXP-2026-00081-exit", ago(140)) },
    { id: "CLG-0025", at: ago(150), action: "Export cleared", declId: "EXP-2026-00081", lotId: "LOT-2026-00481", by: KAYITARE, note: "CustomsReleased.", txHash: tx("EXP-2026-00081-rel", ago(150)) },
    { id: "CLG-0021", at: ago(260), action: "Documents requested", declId: "EXP-2026-00076", lotId: "LOT-2026-00484", by: KAYITARE, note: "Certificate of origin names a different consignee than the invoice.", txHash: tx("EXP-2026-00076-req", ago(260)) },
  ] as CustomsLog[],
};
