// Supply chain operator: shipments, warehouse inventory, processing,
// refining and export. Types and initial (empty) state only (no store import), so the
// main seed can include it; actions live in ./supply.ts.

export type ShipmentStatus = "Pending" | "Dispatched" | "In Transit" | "Receiving" | "Delivered" | "Delayed" | "Discrepancy";
export type ShipEvent = { status: ShipmentStatus; date: string; note?: string };
export type Shipment = {
  id: string; lotId: string; mineral: string; origin: string; destination: string; qtyKg: number; status: ShipmentStatus; departed: string; eta: string; note?: string;
  carrier: string; vehicle: string; driver: string; seal: string; receivedKg?: number; history: ShipEvent[];
};

export type StockStatus = "Available" | "In Transit" | "Pending" | "Reserved";
export type StockLot = { id: string; mineral: string; qtyKg: number; location: string; status: StockStatus; origin: string; updated: string };

export type BatchStatus = "Pending" | "In Progress" | "Quality Check" | "Completed" | "Rejected";
export type ProcBatch = { id: string; lotId: string; mineral: string; inputT: number; progress: number; status: BatchStatus; started: string; outputT?: number };

export type RefineStage = "Intake" | "Refining" | "Quality Testing" | "Refined";
export type RefBatch = { id: string; lotId: string; batchId: string; mineral: string; qtyT: number; progress: number; stage: RefineStage; purity?: number; started: string };

export type DeclStatus = "Draft" | "Submitted" | "Under Review" | "Requires Action" | "Cleared" | "Exported";
/** Papers customs needs before a declaration can be submitted. */
export const EXPORT_DOCS = ["Commercial invoice", "Packing list", "Certificate of origin", "ICGLR regional certificate", "Assay certificate", "RMB export permit"] as const;
export type ExportDocName = (typeof EXPORT_DOCS)[number];
export type ExportDecl = { id: string; lotId: string; mineral: string; qtyKg: number; destination: string; status: DeclStatus; submitted: string; buyer: string; valueUsd: number; royaltyPaid: boolean; docs: Partial<Record<ExportDocName, string>> };

export type ScArea = "shipment" | "inventory" | "processing" | "refinery" | "export";
export type ScActivity = { id: string; area: ScArea; text: string; date: string };

export type Schedule = { id: string; report: string; frequency: "Weekly" | "Monthly" | "Quarterly"; next: string; status: "Active" | "Paused" };

export const WAREHOUSES = ["Main Warehouse", "Regional Depot", "Remote Storage", "Kigali Bonded Store", "Rubavu Depot"];
/** Storage capacity in kg. */
export const CAPACITY: Record<string, number> = { "Main Warehouse": 2500, "Regional Depot": 2000, "Remote Storage": 800, "Kigali Bonded Store": 1500, "Rubavu Depot": 1000, "Kigali Warehouse": 2000 };
export const CARRIERS = ["Kigali Mineral Haulage", "Great Lakes Logistics", "Bollore Transport", "Rwanda Secure Freight"];
/** Royalty paid to RMB before export, as a share of declared value. */
export const ROYALTY: Record<string, number> = { Gold: 0.06, Coltan: 0.04, Tantalum: 0.04, Tin: 0.04, Cassiterite: 0.04, Wolframite: 0.04 };
/** Indicative USD per kg, for declared value suggestions. */
export const USD_PER_KG: Record<string, number> = { Gold: 62000, Coltan: 48, Tantalum: 160, Tin: 26, Cassiterite: 18, Wolframite: 22 };
export const DESTINATIONS = ["Dubai, UAE", "Antwerp, BE", "Shanghai, CN", "Istanbul, TR", "Johannesburg, ZA"];
export const TRANSPORT_POINTS = ["Kigali Warehouse", "Kigali Port", "Mombasa", "Dar es Salaam", "Dubai"];

export const supplySeed = {
  shipments: [] as Shipment[],

  stock: [] as StockLot[],

  batches: [] as ProcBatch[],

  refinery: [] as RefBatch[],

  declarations: [] as ExportDecl[],

  scActivity: [] as ScActivity[],

  schedules: [] as Schedule[],
};
