// Warehouse portal: types and sample data only (no store import) so the main
// seed can include it. Actions and automatic rules live in ./warehouse.ts.
//
// The warehouse is Kigali Bonded Warehouse. Seed dates are relative to today
// so "days in store", expiry reminders and late arrivals stay meaningful.

// (No imports from ./data: it imports this file for the seed.)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const dayStr = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}, ${d.getFullYear()}`;
};

export const WH_NAME = "Kigali Bonded Warehouse";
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

const BAYS: WhBay[] = [
  { id: "A-01", zone: "Zone A · Precious", capacityKg: 400, minerals: ["Gold"] },
  { id: "A-02", zone: "Zone A · Precious", capacityKg: 400, minerals: ["Gold"] },
  { id: "B-01", zone: "Zone B · 3T ores", capacityKg: 12000, minerals: ["Cassiterite", "Wolframite", "Tin"] },
  { id: "B-02", zone: "Zone B · 3T ores", capacityKg: 12000, minerals: ["Cassiterite", "Wolframite", "Tin"] },
  { id: "C-01", zone: "Zone C · Coltan (segregated)", capacityKg: 8000, minerals: ["Coltan", "Tantalum"] },
  { id: "C-02", zone: "Zone C · Coltan (segregated)", capacityKg: 8000, minerals: ["Coltan", "Tantalum"] },
  { id: "Q-01", zone: "Quarantine", capacityKg: 6000, minerals: ["Gold", "Coltan", "Tantalum", "Cassiterite", "Wolframite", "Tin"] },
];

const ev = (date: string, text: string, by: string): WhLotEvent => ({ date, text, by });

export const warehouseSeed = {
  whBays: BAYS,
  whDepositors: [
    { id: "DEP-01", name: "Uwimana Mining Cooperative", kind: "Miner", contact: "jean@uwimana-coop.rw", wallet: "0x7a3f…2a10", rateRwf: 2 },
    { id: "DEP-02", name: "Kamonyi Minerals Ltd", kind: "Trader", contact: "ops@kamonyi-minerals.rw", wallet: "0x41c2…9be3", rateRwf: 2 },
    { id: "DEP-03", name: "Rutongo Tin Partners", kind: "Miner", contact: "store@rutongo.rw", wallet: "0x9d07…11fa", rateRwf: 1.5 },
    { id: "DEP-04", name: "Great Lakes Metals SA", kind: "Buyer", contact: "logistics@glmetals.com", wallet: "0xc3aa…07d4", rateRwf: 2.5 },
  ] as WhDepositor[],
  whLots: [
    { id: "LOT-00120", mineral: "Coltan", grade: "30% Ta₂O₅", kg: 1800, depositorId: "DEP-02", bay: "C-01", status: "Available", received: dayStr(-41), seal: "SL-48790", history: [ev(dayStr(-41), "Received 1,800 kg, seal SL-48790 intact, stored in C-01", "A. Habimana")] },
    { id: "LOT-00131", mineral: "Cassiterite", grade: "65% Sn", kg: 5200, depositorId: "DEP-03", bay: "B-01", status: "Available", received: dayStr(-120), seal: "SL-48802", history: [ev(dayStr(-120), "Received 5,200 kg, stored in B-01", "A. Habimana")] },
    { id: "LOT-00134", mineral: "Wolframite", grade: "60% WO₃", kg: 3100, depositorId: "DEP-01", bay: "B-02", status: "Reserved", received: dayStr(-22), seal: "SL-48811", history: [ev(dayStr(-22), "Received 3,100 kg, stored in B-02", "A. Habimana"), ev(dayStr(-6), "Reserved for release REL-0002", "System")] },
    { id: "LOT-00138", mineral: "Gold", grade: "92% Au doré", kg: 42, depositorId: "DEP-01", bay: "A-01", status: "Available", received: dayStr(-15), seal: "SL-48830", history: [ev(dayStr(-15), "Received 42 kg, stored in A-01 (vault)", "C. Uwase")] },
    { id: "LOT-00141", mineral: "Coltan", grade: "28% Ta₂O₅", kg: 2400, depositorId: "DEP-01", bay: "Q-01", status: "On hold", received: dayStr(-9), seal: "SL-48844", history: [ev(dayStr(-9), "Received 2,376 kg against 2,400 kg dispatched (-1.0%). Held for weight mismatch", "System")] },
    { id: "LOT-00144", mineral: "Cassiterite", grade: "70% Sn", kg: 4600, depositorId: "DEP-04", bay: "B-01", status: "Available", received: dayStr(-4), seal: "SL-48851", history: [ev(dayStr(-4), "Received 4,600 kg, stored in B-01", "A. Habimana")] },
  ] as WhLot[],
  whInbound: [
    { id: "INB-0007", lotId: "LOT-00152", mineral: "Coltan", grade: "31% Ta₂O₅", depositorId: "DEP-02", transporter: "Nyungwe Logistics", driver: "Eric Mugisha", vehicle: "RAD 412 K", seal: "SL-48870", dispatchedKg: 2100, dispatched: dayStr(-1), eta: dayStr(0), route: "Rubavu → Kigali", status: "Expected" },
    { id: "INB-0008", lotId: "LOT-00153", mineral: "Gold", grade: "90% Au doré", depositorId: "DEP-01", transporter: "SecureMove Rwanda", driver: "Paul Nshimiye", vehicle: "RAE 077 B", seal: "SL-48872", dispatchedKg: 18, dispatched: dayStr(0), eta: dayStr(1), route: "Musanze → Kigali", status: "Expected" },
    { id: "INB-0009", lotId: "LOT-00154", mineral: "Wolframite", grade: "58% WO₃", depositorId: "DEP-03", transporter: "Nyungwe Logistics", driver: "Jean Bosco", vehicle: "RAC 903 F", seal: "SL-48875", dispatchedKg: 2800, dispatched: dayStr(-3), eta: dayStr(-1), route: "Rutongo → Kigali", status: "Expected", offRoute: true },
    { id: "INB-0006", lotId: "LOT-00141", mineral: "Coltan", grade: "28% Ta₂O₅", depositorId: "DEP-01", transporter: "Nyungwe Logistics", driver: "Eric Mugisha", vehicle: "RAD 412 K", seal: "SL-48844", dispatchedKg: 2400, dispatched: dayStr(-10), eta: dayStr(-9), route: "Rubavu → Kigali", status: "Disputed", receipt: { gross: 2896, tare: 520, net: 2376, sealOk: true, sealSeen: "SL-48844", bay: "Q-01", photos: ["arrival-1.jpg", "scale.jpg"], date: dayStr(-9), by: "A. Habimana", diffPct: -1, driverSigned: true } },
    { id: "INB-0005", lotId: "LOT-00144", mineral: "Cassiterite", grade: "70% Sn", depositorId: "DEP-04", transporter: "SecureMove Rwanda", driver: "Paul Nshimiye", vehicle: "RAE 077 B", seal: "SL-48851", dispatchedKg: 4600, dispatched: dayStr(-5), eta: dayStr(-4), route: "Rutongo → Kigali", status: "Received", receipt: { gross: 5310, tare: 710, net: 4600, sealOk: true, sealSeen: "SL-48851", bay: "B-01", photos: ["arrival.jpg"], date: dayStr(-4), by: "A. Habimana", diffPct: 0, driverSigned: true } },
  ] as WhInbound[],
  whReleases: [
    { id: "REL-0002", lotId: "LOT-00134", requestedBy: "DEP-01", destination: "Kigali Processing Plant", transporter: "Nyungwe Logistics", requested: dayStr(-6), status: "Requested", escrowReleased: true },
    { id: "REL-0003", lotId: "LOT-00120", requestedBy: "DEP-02", destination: "Great Lakes Metals SA · Mombasa", transporter: "SecureMove Rwanda", requested: dayStr(-2), status: "Requested", escrowReleased: false },
    { id: "REL-0004", lotId: "LOT-00131", requestedBy: "DEP-03", destination: "Rwanda Tin Smelter", transporter: "Nyungwe Logistics", requested: dayStr(-1), status: "Requested", escrowReleased: true },
    { id: "REL-0001", lotId: "LOT-00109", requestedBy: "DEP-02", destination: "Kigali Processing Plant", transporter: "Nyungwe Logistics", requested: dayStr(-30), status: "Released", escrowReleased: true, handover: { kg: 1500, newSeal: "SL-48760", date: dayStr(-29), by: "D. Mutoni", transporterSigned: true } },
  ] as WhRelease[],
  whReceipts: [
    { id: "WR-0120", lotId: "LOT-00120", depositorId: "DEP-02", kg: 1800, issued: dayStr(-41), status: "Pledged", lender: "Bank of Kigali", tx: "0x5e1a…77c0" },
    { id: "WR-0131", lotId: "LOT-00131", depositorId: "DEP-03", kg: 5200, issued: dayStr(-120), status: "Active", tx: "0x8b42…1d93" },
    { id: "WR-0134", lotId: "LOT-00134", depositorId: "DEP-01", kg: 3100, issued: dayStr(-22), status: "Active", tx: "0x2f07…c4e1" },
    { id: "WR-0138", lotId: "LOT-00138", depositorId: "DEP-01", kg: 42, issued: dayStr(-15), status: "Active", tx: "0x93cd…08ab" },
    { id: "WR-0141", lotId: "LOT-00141", depositorId: "DEP-01", kg: 2376, issued: dayStr(-9), status: "Active", tx: "0x61be…f2a4" },
    { id: "WR-0144", lotId: "LOT-00144", depositorId: "DEP-04", kg: 4600, issued: dayStr(-4), status: "Active", tx: "0xd4a8…5c17" },
    { id: "WR-0109", lotId: "LOT-00109", depositorId: "DEP-02", kg: 1500, issued: dayStr(-75), status: "Released", tx: "0x17fe…a209" },
  ] as WhReceipt[],
  whCases: [
    { id: "DSC-0011", lotId: "LOT-00141", kind: "Weight mismatch", detail: "2,376 kg weighed against 2,400 kg dispatched (-1.0%, allowed ±0.5%).", opened: dayStr(-9), status: "Open", auto: true },
    { id: "DSC-0010", lotId: "LOT-00131", kind: "Count variance", detail: "Spot check found 5,180 kg against 5,200 kg recorded.", opened: dayStr(-35), status: "Resolved", findings: "Re-weighed on the calibrated scale: 5,200 kg. The first reading used the uncalibrated floor scale.", closed: dayStr(-33) },
  ] as WhCase[],
  whCounts: [
    { id: "CNT-0006", kind: "Spot check", date: dayStr(2), bays: ["B-01", "C-01"], status: "Scheduled", lines: [] },
    { id: "CNT-0005", kind: "Full count", date: dayStr(-28), bays: ["A-01", "A-02", "B-01", "B-02", "C-01", "C-02", "Q-01"], status: "Approved", lines: [{ lotId: "LOT-00120", expected: 1800, counted: 1800 }, { lotId: "LOT-00131", expected: 5200, counted: 5200 }], countedBy: "C. Uwase", approvedBy: "D. Mutoni" },
  ] as WhCount[],
  whInvoices: [
    { id: "INV-0021", depositorId: "DEP-02", month: "Last month", kgDays: 54000, amount: 108000, issued: dayStr(-29), due: dayStr(1), status: "Unpaid", reminders: 1 },
    { id: "INV-0022", depositorId: "DEP-03", month: "Last month", kgDays: 156000, amount: 234000, issued: dayStr(-29), due: dayStr(1), status: "Paid", paid: dayStr(-12), reminders: 0 },
    { id: "INV-0023", depositorId: "DEP-01", month: "Last month", kgDays: 93000, amount: 186000, issued: dayStr(-29), due: dayStr(1), status: "Paid", paid: dayStr(-20), reminders: 0 },
    { id: "INV-0019", depositorId: "DEP-02", month: "Two months ago", kgDays: 48000, amount: 96000, issued: dayStr(-60), due: dayStr(-30), status: "Overdue", reminders: 2 },
  ] as WhInvoice[],
  whDocs: [
    { id: "WD-01", name: "Bonded storage licence", kind: "Licence", number: "RRA-BW-2025-012", issuer: "Rwanda Revenue Authority", expires: dayStr(24), file: "Bonded_Storage_Licence.pdf", blocksReceiving: true },
    { id: "WD-02", name: "RRA tax clearance certificate", kind: "Tax", number: "TCC-2025-55120", issuer: "Rwanda Revenue Authority", expires: dayStr(140), file: "Tax_Clearance.pdf" },
    { id: "WD-03", name: "Goods-in-storage insurance certificate", kind: "Insurance", number: "SNM-WH-77810", issuer: "Sanlam Rwanda", expires: dayStr(55), file: "Insurance_Certificate.pdf" },
    { id: "WD-04", name: "Company registration (RDB)", kind: "Company", number: "RDB-104455821", issuer: "Rwanda Development Board", expires: dayStr(900), file: "RDB_Certificate.pdf" },
    { id: "WD-05", name: "Weighbridge calibration certificate", kind: "Inspection", number: "RSB-CAL-2025-0381", issuer: "Rwanda Standards Board", expires: dayStr(6), file: "Scale_Calibration.pdf" },
  ] as WhDoc[],
  whInspections: [
    { id: "WINS-0004", date: dayStr(-18), inspector: "Jean Uwimana", authority: "RMB", status: "Findings open", findings: [
      { id: "F1", text: "Label every quarantine pallet with its lot ID and hold reason", due: dayStr(5), done: false },
      { id: "F2", text: "Repair the CCTV camera covering Zone C", due: dayStr(-2), done: false },
      { id: "F3", text: "File the weighbridge calibration certificate", due: dayStr(-10), done: true, doneOn: dayStr(-12) },
    ] },
    { id: "WINS-0005", date: dayStr(20), inspector: "D. Mutoni", authority: "RRA", status: "Scheduled", findings: [] },
    { id: "WINS-0003", date: dayStr(-110), inspector: "Jean Uwimana", authority: "RMB", status: "Closed", findings: [{ id: "F1", text: "Separate coltan from 3T ores", due: dayStr(-95), done: true, doneOn: dayStr(-100) }] },
  ] as WhInspection[],
  whPolicy: { number: "SNM-WH-77810", insurer: "Sanlam Rwanda", coverUsd: 1_500_000, expires: dayStr(55) } as WhPolicy,
  whClaims: [{ id: "WCL-0002", lotId: "LOT-00099", reason: "Water damage to 3 bags after roof leak", amountUsd: 1260, status: "Approved", created: dayStr(-140) }] as WhClaim[],
  whStaff: [
    { id: "ST-01", name: "Diane Mutoni", role: "Manager", wallet: "0x4b19…e7c2", phone: "+250 788 410 220", active: true, added: dayStr(-400) },
    { id: "ST-02", name: "Claude Uwase", role: "Supervisor", wallet: "0x0e6d…3a91", phone: "+250 788 410 221", active: true, added: dayStr(-300) },
    { id: "ST-03", name: "Alain Habimana", role: "Gate officer", wallet: "0x7c52…b018", phone: "+250 788 410 222", active: true, added: dayStr(-200) },
    { id: "ST-04", name: "Grace Ingabire", role: "Storekeeper", wallet: "0xa8f3…41d6", phone: "+250 788 410 223", active: true, added: dayStr(-150) },
  ] as WhStaff[],
  /** The staff member using the portal (their wallet); "View as" switches it for the demo. */
  whMe: "ST-01",
  whActivity: [
    { id: "WA-0005", text: "Release REL-0004 requested for LOT-00131 by Rutongo Tin Partners", date: dayStr(-1), by: "Rutongo Tin Partners", href: "/warehouse/releases/REL-0004" },
    { id: "WA-0004", text: "LOT-00144 received: 4,600 kg, seal intact, stored in B-01", date: dayStr(-4), by: "A. Habimana", href: "/warehouse/stock/LOT-00144" },
    { id: "WA-0003", text: "Weight mismatch on LOT-00141 (-1.0%). Lot held in quarantine", date: dayStr(-9), by: "System", href: "/warehouse/discrepancies" },
    { id: "WA-0002", text: "Invoices issued for last month: 4 depositors", date: dayStr(-29), by: "System", href: "/warehouse/billing" },
    { id: "WA-0001", text: "LOT-00109 released to Nyungwe Logistics, new seal SL-48760", date: dayStr(-29), by: "D. Mutoni", href: "/warehouse/releases/REL-0001" },
  ] as WhActivity[],
};
