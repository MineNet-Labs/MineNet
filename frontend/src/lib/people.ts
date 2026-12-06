// HR and site operations: attendance, payroll, leave, safety incidents and
// shift reports. Types and initial (empty) state.

export type AttendanceStatus = "Present" | "Absent" | "Leave" | "Half day";
export type Attendance = { id: string; workerId: string; date: string; status: AttendanceStatus };

export type PayLine = { workerId: string; days: number; rate: number; gross: number; deductions: number; net: number };
export type PayRun = { id: string; month: string; status: "Draft" | "Approved" | "Paid"; lines: PayLine[]; created: string; paid?: string; /** "auto" when the payroll wallet paid it on pay day. */ by?: "auto" | "manual" };

export type LeaveType = "Annual" | "Sick" | "Family" | "Unpaid";
export type LeaveStatus = "Pending" | "Approved" | "Rejected";
export type Leave = { id: string; workerId: string; type: LeaveType; from: string; to: string; days: number; reason: string; status: LeaveStatus; requested: string };

export type Severity = "Low" | "Medium" | "High";
export type IncidentStatus = "Open" | "Investigating" | "Closed";
export type Incident = {
  id: string;
  siteId: string;
  shaftId?: string;
  date: string;
  kind: string;
  severity: Severity;
  injured: number;
  description: string;
  actions?: string;
  status: IncidentStatus;
  reportedBy: string;
};

export type ShiftReport = { id: string; siteId: string; date: string; shift: "Day" | "Night"; crew: number; outputKg: number; hours: number; notes: string; by: string };

/** Daily pay (RWF) by work category; HR can override per run. */
export const DAILY_RATE: Record<string, number> = {
  Miner: 6000,
  Loader: 5000,
  Sorter: 5000,
  "Mineral Sorter": 5500,
  "Site assistant": 5500,
  "Transport support": 5500,
  Supervisor: 9000,
};
export const rateFor = (category: string) => DAILY_RATE[category] ?? 5000;
/** RSSB pension (3% employee share) as the standard deduction. */
export const DEDUCTION_PCT = 0.03;

export const INCIDENT_KINDS = ["Rock fall", "Equipment injury", "Flooding", "Ventilation / gas", "Explosives", "Slip or fall", "Near miss", "Environmental spill"];

export const peopleSeed = {
  attendance: [] as Attendance[],
  payruns: [] as PayRun[],
  leaves: [] as Leave[],
  incidents: [] as Incident[],
  shiftReports: [] as ShiftReport[],
};
