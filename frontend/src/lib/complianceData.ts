// Compliance & oversight (auditor): inspections, verifications, compliance
// cases, facilities and documents. Types and initial (empty) state only, so the main
// seed can include it; actions live in ./compliance.ts.

export type Priority = "High" | "Medium" | "Low";

export const INSPECTION_TYPES = ["Site Audit", "Document Review", "Compliance Audit", "Environmental", "Security Check", "Process Audit", "Trade Compliance", "Facility Audit"] as const;
export type InspectionType = (typeof INSPECTION_TYPES)[number];
export type CoInspectionStatus = "Pending" | "Scheduled" | "In Progress" | "Completed" | "Overdue";
export type CoInspection = { id: string; type: InspectionType; facilityId: string; due: string; time: string; priority: Priority; status: CoInspectionStatus; inspector: string; result?: "Pass" | "Fail"; findings?: string; completed?: string };

export const VERIFY_TYPES = ["Certificate", "Quality Report", "Compliance Doc", "Origin Certificate", "Lab Certificate"] as const;
export type VerifyType = (typeof VERIFY_TYPES)[number];
export type VerifyStatus = "Pending" | "In Review" | "Approved" | "Rejected";
export type Verification = { id: string; type: VerifyType; ref: string; submittedBy: string; submitted: string; priority: Priority; status: VerifyStatus; note?: string; decided?: string; checks: { label: string; ok?: boolean }[] };

export type CaseStatus = "Pending Review" | "Action Required" | "Escalated" | "Due Today" | "Resolved" | "Closed";
export type CaseNote = { by: string; date: string; text: string };
export type CoCase = { id: string; ref: string; issue: string; responsible: string; opened: string; age: string; status: CaseStatus; severity: Priority; stage: "Mining Origin" | "Transport" | "Receiving" | "Processing" | "Export"; notes: CaseNote[] };

export const FACILITY_TYPES = ["Mining Site", "Processing Plant", "Refinery", "Storage", "Export Facility"] as const;
export type FacilityType = (typeof FACILITY_TYPES)[number];
export type FacilityStatus = "Operational" | "Under Review" | "Suspended";
export type Compliance = "Compliant" | "Requires Attention" | "Non-Compliant";
export type Facility = { id: string; name: string; type: FacilityType; location: string; lat: number; lng: number; status: FacilityStatus; compliance: Compliance; lastAudit: string; operator: string; licence: string };

export const DOC_CATEGORIES = ["Certificates", "Licences", "Inspection Reports", "Compliance Records", "Shipment Documents", "Export Declarations", "Other Documents"] as const;
export type DocCategory = (typeof DOC_CATEGORIES)[number];
export type CoDocStatus = "Verified" | "Pending Review" | "Expired" | "Archived";
export type CoDoc = { id: string; name: string; category: DocCategory; type: "Certificate" | "Report" | "Declaration" | "Licence" | "Record"; related: string; uploadedBy: string; date: string; status: CoDocStatus; expires?: string; file: string };

export type CoArea = "inspection" | "verification" | "case" | "site" | "document" | "report";
export type CoActivity = { id: string; area: CoArea; text: string; actor: string; date: string; tag: "Completed" | "Verified" | "Pending" | "Approved" | "Info" | "Review" | "Flagged" };

export type ReportRun = { id: string; name: string; slug: string; type: string; by: string; date: string; status: "Ready" | "Processing"; downloads: number };

export const complianceSeed = {
  facilities: [] as Facility[],

  coInspections: [] as CoInspection[],

  verifications: [] as Verification[],

  cases: [] as CoCase[],

  coDocs: [] as CoDoc[],

  coActivity: [] as CoActivity[],

  reportRuns: [] as ReportRun[],
};
