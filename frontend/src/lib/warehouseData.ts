// Warehouse portal: types and initial (empty) state only (no store import) so the main
// seed can include it. Actions and automatic rules live in ./warehouse.ts.

// (No imports from ./data: it imports this file for the seed.)

export const WH_NAME = "Your warehouse";
export const WH_AUDIENCE = "warehouse";
/** Weight difference allowed between dispatch and arrival before a lot is held. */
export const TOLERANCE_PCT = 0.5;
/** A lot stored longer than this is flagged. */
export const LONG_STAY_DAYS = 90;
/** An open case older than this is escalated to the auditor automatically. */
export const ESCALATE_AFTER_DAYS = 7;

export type StaffRole = "Gate officer" | "Storekeeper" | "Supervisor" | "Manager";
export type WhAction = "receive" | "move" | "count" | "release" | "approveCount" | "resolve" | "fees" | "team" | "documents";
/** Who may do what. Every action is signed by the person's wallet. */
export const PERMISSIONS: Record<WhAction, { label: string; roles: StaffRole[] }> = {
  receive: { label: "Receive lots at the gate", roles: ["Gate officer", "Supervisor", "Manager"] },
  move: { label: "Move lots between bays", roles: ["Storekeeper", "Supervisor", "Manager"] },
  count: { label: "Record stock counts", roles: ["Storekeeper", "Supervisor", "Manager"] },
  release: { label: "Approve and hand over releases", roles: ["Supervisor", "Manager"] },
  approveCount: { label: "Sign off stock counts", roles: ["Supervisor", "Manager"] },
  resolve: { label: "Resolve holds and discrepancies", roles: ["Supervisor", "Manager"] },
  fees: { label: "Set rates, waive fees, override fee blocks", roles: ["Manager"] },
  team: { label: "Add staff and assign roles", roles: ["Manager"] },
  documents: { label: "Upload licences and renewals", roles: ["Supervisor", "Manager"] },
};

export type WhBay = { id: string; zone: string; capacityKg: number; minerals: string[] };
export type WhLotStatus = "Available" | "Reserved" | "On hold" | "Quarantined" | "Released";
export type WhLotEvent = { date: string; text: string; by: string };
export type WhLot = {
  id: string; mineral: string; grade: string; kg: number; depositorId: string; bay: string; status: WhLotStatus;
  received: string; seal: string; history: WhLotEvent[]; released?: string;
};
export type InboundStatus = "Expected" | "Received" | "Disputed";
export type WhInbound = {
  id: string; lotId: string; mineral: string; grade: string; depositorId: string; transporter: string; driver: string; vehicle: string;
  seal: string; dispatchedKg: number; dispatched: string; eta: string; route: string; status: InboundStatus; offRoute?: boolean;
  receipt?: { gross: number; tare: number; net: number; sealOk: boolean; sealSeen: string; bay: string; photos: string[]; date: string; by: string; diffPct: number; driverSigned: boolean };
};
export type ReleaseStatus = "Requested" | "Released" | "Rejected";
export type WhRelease = {
  id: string; lotId: string; requestedBy: string; destination: string; transporter: string; requested: string; status: ReleaseStatus;
  /** Buyer's payment held in escrow has been released to the seller. */
  escrowReleased: boolean; feeOverride?: boolean; note?: string;
  handover?: { kg: number; newSeal: string; date: string; by: string; transporterSigned: boolean };
};
export type ReceiptStatus = "Active" | "Pledged" | "Released" | "Cancelled";
export type WhReceipt = { id: string; lotId: string; depositorId: string; kg: number; issued: string; status: ReceiptStatus; lender?: string; tx: string };
export type CaseKind = "Weight mismatch" | "Broken seal" | "Count variance" | "Compliance flag" | "Damage";
export type CaseStatus = "Open" | "Investigating" | "Resolved" | "Escalated";
export type WhCase = { id: string; lotId: string; kind: CaseKind; detail: string; opened: string; status: CaseStatus; findings?: string; closed?: string; auto?: boolean };
export type CountStatus = "Scheduled" | "Counted" | "Approved";
export type CountLine = { lotId: string; expected: number; counted?: number };
export type WhCount = { id: string; kind: "Full count" | "Spot check"; date: string; bays: string[]; status: CountStatus; lines: CountLine[]; countedBy?: string; approvedBy?: string };
export type WhDepositor = { id: string; name: string; kind: "Miner" | "Trader" | "Buyer"; contact: string; wallet: string; rateRwf: number };
export type InvoiceStatus = "Unpaid" | "Paid" | "Overdue" | "Waived";
export type WhInvoice = { id: string; depositorId: string; month: string; kgDays: number; amount: number; issued: string; due: string; status: InvoiceStatus; paid?: string; reminders: number };
export type WhDoc = { id: string; name: string; kind: "Licence" | "Tax" | "Insurance" | "Inspection" | "Company"; number: string; issuer: string; expires: string; file: string; blocksReceiving?: boolean };
export type WhFinding = { id: string; text: string; due: string; done: boolean; doneOn?: string };
export type WhInspection = { id: string; date: string; inspector: string; authority: string; status: "Scheduled" | "Findings open" | "Closed"; findings: WhFinding[] };
export type WhClaimStatus = "Draft" | "Submitted" | "Approved" | "Rejected";
export type WhClaim = { id: string; lotId: string; reason: string; amountUsd: number; status: WhClaimStatus; created: string };
export type WhPolicy = { number: string; insurer: string; coverUsd: number; expires: string };
export type WhStaff = { id: string; name: string; role: StaffRole; wallet: string; phone: string; active: boolean; added: string };
export type WhActivity = { id: string; text: string; date: string; by: string; href?: string };

export const warehouseSeed = {
  whBays: [] as WhBay[],
  whDepositors: [] as WhDepositor[],
  whLots: [] as WhLot[],
  whInbound: [] as WhInbound[],
  whReleases: [] as WhRelease[],
  whReceipts: [] as WhReceipt[],
  whCases: [] as WhCase[],
  whCounts: [] as WhCount[],
  whInvoices: [] as WhInvoice[],
  whDocs: [] as WhDoc[],
  whInspections: [] as WhInspection[],
  /** The warehouse's goods-in-storage policy, once recorded. */
  whPolicy: null as WhPolicy | null,
  whClaims: [] as WhClaim[],
  /** The signed-in warehouse manager seat; more staff are added from the team page. */
  whStaff: [{ id: "ST-01", name: "Warehouse manager", role: "Manager", wallet: "", phone: "", active: true, added: "" }] as WhStaff[],
  /** The staff member using the portal (their wallet). */
  whMe: "ST-01",
  whActivity: [] as WhActivity[],
};
