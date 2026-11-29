// Compliance & oversight (auditor): inspections, verifications, compliance
// cases, facilities and documents. Types and sample data only, so the main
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

const insp = (id: string, type: InspectionType, facilityId: string, due: string, time: string, priority: Priority, status: CoInspectionStatus, inspector = "Aline Niyonzima"): CoInspection => ({ id, type, facilityId, due, time, priority, status, inspector });
const ver = (id: string, type: VerifyType, ref: string, submittedBy: string, submitted: string, priority: Priority, status: VerifyStatus): Verification => ({
  id, type, ref, submittedBy, submitted, priority, status,
  checks: [{ label: "Issuer and signature match the register" }, { label: "Lot ID, weight and grade match the passport" }, { label: "Dates are valid and not expired" }, { label: "No duplicate submission for this lot" }].map((c) => ({ ...c, ok: status === "Approved" ? true : status === "Rejected" ? c.label.startsWith("Lot") ? false : true : undefined })),
});

export const complianceSeed = {
  facilities: [
    { id: "FAC-001", name: "Nyabihu Mining Site", type: "Mining Site", location: "Nyabihu, RW", lat: -1.65, lng: 29.51, status: "Operational", compliance: "Compliant", lastAudit: "Jun 20, 2025", operator: "Uwimana Mining Cooperative", licence: "ML-2025-083" },
    { id: "FAC-002", name: "Ruhango Processing Plant", type: "Processing Plant", location: "Ruhango, RW", lat: -2.23, lng: 29.78, status: "Operational", compliance: "Compliant", lastAudit: "Jun 18, 2025", operator: "Ruhango Minerals Ltd", licence: "PP-2024-014" },
    { id: "FAC-003", name: "Musanze Refinery", type: "Refinery", location: "Musanze, RW", lat: -1.5, lng: 29.63, status: "Under Review", compliance: "Requires Attention", lastAudit: "Jun 15, 2025", operator: "Virunga Refining", licence: "RF-2023-006" },
    { id: "FAC-004", name: "Kigali Storage Facility", type: "Storage", location: "Kigali, RW", lat: -1.95, lng: 30.06, status: "Operational", compliance: "Compliant", lastAudit: "Jun 12, 2025", operator: "MineNet Logistics", licence: "ST-2024-031" },
    { id: "FAC-005", name: "Butare Export Terminal", type: "Export Facility", location: "Huye, RW", lat: -2.6, lng: 29.74, status: "Operational", compliance: "Compliant", lastAudit: "Jun 10, 2025", operator: "Rwanda Export Hub", licence: "EX-2024-002" },
    { id: "FAC-006", name: "Musanze Mine", type: "Mining Site", location: "Musanze, RW", lat: -1.48, lng: 29.6, status: "Operational", compliance: "Compliant", lastAudit: "May 30, 2025", operator: "Uwimana Mining Cooperative", licence: "ML-2025-087" },
    { id: "FAC-007", name: "Gisenyi Site", type: "Mining Site", location: "Rubavu, RW", lat: -1.7, lng: 29.26, status: "Operational", compliance: "Compliant", lastAudit: "Jun 27, 2025", operator: "Lake Kivu Mining", licence: "ML-2024-061" },
    { id: "FAC-008", name: "Kigali Export Facility", type: "Export Facility", location: "Kigali, RW", lat: -1.97, lng: 30.1, status: "Operational", compliance: "Compliant", lastAudit: "Jun 05, 2025", operator: "Rwanda Export Hub", licence: "EX-2024-005" },
    { id: "FAC-009", name: "Kigali Refinery", type: "Refinery", location: "Kigali, RW", lat: -1.93, lng: 30.12, status: "Operational", compliance: "Non-Compliant", lastAudit: "Apr 18, 2025", operator: "Aldango Refinery", licence: "RF-2022-001" },
    { id: "FAC-010", name: "Gicumbi Storage", type: "Storage", location: "Gicumbi, RW", lat: -1.58, lng: 30.07, status: "Under Review", compliance: "Compliant", lastAudit: "—", operator: "Northern Depots", licence: "ST-2025-040" },
    { id: "FAC-011", name: "Rutongo Mine", type: "Mining Site", location: "Rulindo, RW", lat: -1.8, lng: 30.05, status: "Operational", compliance: "Compliant", lastAudit: "May 22, 2025", operator: "Rutongo Mines Ltd", licence: "ML-2025-093" },
    { id: "FAC-012", name: "Nyabihu Processing Plant", type: "Processing Plant", location: "Nyabihu, RW", lat: -1.67, lng: 29.55, status: "Operational", compliance: "Compliant", lastAudit: "Jun 02, 2025", operator: "Uwimana Mining Cooperative", licence: "PP-2025-019" },
  ] as Facility[],

  coInspections: [
    insp("INSP-2025-1047", "Site Audit", "FAC-012", "Jul 30, 2025", "09:00", "High", "Pending"),
    insp("INSP-2025-1048", "Document Review", "FAC-008", "Jul 30, 2025", "14:00", "Medium", "Pending", "Michael Karemera"),
    insp("INSP-2025-1049", "Compliance Audit", "FAC-006", "Jul 31, 2025", "10:00", "High", "Scheduled"),
    insp("INSP-2025-1050", "Environmental", "FAC-007", "Aug 01, 2025", "09:30", "Medium", "Scheduled", "Leah Ndayisaba"),
    insp("INSP-2025-1051", "Security Check", "FAC-004", "Aug 01, 2025", "11:00", "Low", "Scheduled", "Michael Karemera"),
    insp("INSP-2025-1052", "Process Audit", "FAC-009", "Jul 28, 2025", "10:00", "High", "Overdue"),
    insp("INSP-2025-1053", "Trade Compliance", "FAC-005", "Aug 02, 2025", "13:00", "Medium", "Scheduled", "Leah Ndayisaba"),
    insp("INSP-2025-1054", "Facility Audit", "FAC-010", "Aug 03, 2025", "09:00", "Low", "Scheduled"),
    { ...insp("INSP-2025-1046", "Environmental", "FAC-007", "Jul 29, 2025", "08:00", "Medium", "Completed"), result: "Pass", findings: "Water discharge within limits. Tailings dam inspected, no seepage.", completed: "Jul 29, 2025" },
    { ...insp("INSP-2025-1044", "Site Audit", "FAC-001", "Jul 20, 2025", "09:00", "High", "Completed", "Michael Karemera"), result: "Pass", findings: "Registers up to date. Workers' PPE compliant.", completed: "Jun 20, 2025" },
    { ...insp("INSP-2025-1043", "Process Audit", "FAC-003", "Jul 15, 2025", "10:00", "High", "Completed", "Leah Ndayisaba"), result: "Fail", findings: "Assay records missing for two batches.", completed: "Jun 15, 2025" },
  ] as CoInspection[],

  verifications: [
    ver("VER-2025-1047", "Certificate", "LOT-2026-00481", "R. Mugenzi", "Jul 29, 2025", "High", "Pending"),
    ver("VER-2025-1046", "Quality Report", "BATCH-2026-00126", "A. Niyomugabo", "Jul 29, 2025", "Medium", "In Review"),
    ver("VER-2025-1045", "Compliance Doc", "EXP-2026-00081", "D. Mutoni", "Jul 28, 2025", "Low", "Approved"),
    ver("VER-2025-1044", "Origin Certificate", "LOT-2026-00480", "P. Habimana", "Jul 28, 2025", "Medium", "In Review"),
    ver("VER-2025-1043", "Lab Certificate", "BATCH-2026-00125", "S. Uwimana", "Jul 27, 2025", "Low", "Approved"),
    ver("VER-2025-1042", "Certificate", "LOT-2026-00482", "R. Mugenzi", "Jul 26, 2025", "High", "Pending"),
    ver("VER-2025-1041", "Origin Certificate", "LOT-2026-00468", "J. Rwasa", "Jul 25, 2025", "Medium", "Rejected"),
    ver("VER-2025-1040", "Quality Report", "BATCH-2026-00128", "A. Niyomugabo", "Jul 24, 2025", "Low", "Pending"),
  ] as Verification[],

  cases: [
    { id: "CC-2026-0051", ref: "LOT-2026-00481", issue: "Missing receiving weight confirmation", responsible: "Logistics Officer", opened: "Jul 29, 2025", age: "2h ago", status: "Pending Review", severity: "Medium", stage: "Receiving", notes: [{ by: "System", date: "Jul 29, 2025", text: "Receiving record has no signed weight slip." }] },
    { id: "CC-2026-0050", ref: "SHP-2026-00318", issue: "Document mismatch", responsible: "Transport Manager", opened: "Jul 29, 2025", age: "3h ago", status: "Action Required", severity: "High", stage: "Transport", notes: [{ by: "Jean Uwimana", date: "Jul 29, 2025", text: "Waybill seal number differs from the packing list." }] },
    { id: "CC-2026-0049", ref: "BATCH-2026-00126", issue: "Verification pending", responsible: "Processing Lead", opened: "Jul 29, 2025", age: "5h ago", status: "Escalated", severity: "High", stage: "Processing", notes: [{ by: "Jean Uwimana", date: "Jul 29, 2025", text: "Quality report still not verified after 48 hours. Escalated to the plant manager." }] },
    { id: "CC-2026-0048", ref: "EXP-2026-00081", issue: "Certificate review", responsible: "Export Officer", opened: "Jul 28, 2025", age: "1d ago", status: "Due Today", severity: "Low", stage: "Export", notes: [] },
    { id: "CC-2026-0047", ref: "FAC-009", issue: "Assay records missing at Kigali Refinery", responsible: "Refinery Operator", opened: "Jul 15, 2025", age: "14d ago", status: "Action Required", severity: "High", stage: "Processing", notes: [{ by: "Leah Ndayisaba", date: "Jul 15, 2025", text: "Two batches without assay records. Corrective plan requested." }] },
    { id: "CC-2026-0045", ref: "LOT-2026-00470", issue: "Origin declaration incomplete", responsible: "Site Manager", opened: "Jul 20, 2025", age: "9d ago", status: "Closed", severity: "Low", stage: "Mining Origin", notes: [{ by: "Michael Karemera", date: "Jul 27, 2025", text: "Signed origin declaration received. Case closed." }] },
  ] as CoCase[],

  coDocs: [
    { id: "CD-0001", name: "Certificate of Origin – LOT-2026-00481", category: "Certificates", type: "Certificate", related: "Lot: LOT-2026-00481", uploadedBy: "A. Niyomugabo", date: "Jul 28, 2025", status: "Verified", file: "COO-LOT-2026-00481.pdf" },
    { id: "CD-0002", name: "Inspection Report – Nyabihu Site", category: "Inspection Reports", type: "Report", related: "Site: Nyabihu", uploadedBy: "D. Mutoni", date: "Jul 27, 2025", status: "Verified", file: "INSP-Nyabihu.pdf" },
    { id: "CD-0003", name: "Export Declaration – June 2025", category: "Export Declarations", type: "Declaration", related: "Shipment: SHP-2026-00318", uploadedBy: "P. Habimana", date: "Jul 26, 2025", status: "Pending Review", file: "EXP-June-2025.pdf" },
    { id: "CD-0004", name: "Compliance Audit – Q2 2025", category: "Compliance Records", type: "Report", related: "All Sites", uploadedBy: "S. Uwimana", date: "Jul 25, 2025", status: "Verified", file: "Audit-Q2-2025.pdf" },
    { id: "CD-0005", name: "Quality Certificate – REF-2026-00054", category: "Certificates", type: "Certificate", related: "Refinery: Musanze", uploadedBy: "J. Rwasa", date: "Jul 24, 2025", status: "Verified", expires: "Aug 08, 2025", file: "QC-REF-00054.pdf" },
    { id: "CD-0006", name: "Mining Licence – Nyabihu", category: "Licences", type: "Licence", related: "Site: Nyabihu", uploadedBy: "J. Uwimana", date: "Nov 02, 2023", status: "Verified", expires: "Aug 03, 2025", file: "ML-2025-083.pdf" },
    { id: "CD-0007", name: "Export Certificate – LOT-2026-00481", category: "Certificates", type: "Certificate", related: "Lot: LOT-2026-00481", uploadedBy: "P. Habimana", date: "Jun 27, 2025", status: "Verified", expires: "Aug 05, 2025", file: "EXC-LOT-2026-00481.pdf" },
    { id: "CD-0008", name: "Processing Report – Musanze", category: "Inspection Reports", type: "Report", related: "Facility: Musanze Refinery", uploadedBy: "J. Rwasa", date: "Jul 29, 2025", status: "Verified", file: "Processing-Musanze.pdf" },
    { id: "CD-0009", name: "Audit Findings – Q2 2025", category: "Compliance Records", type: "Record", related: "All Sites", uploadedBy: "D. Mutoni", date: "Jul 28, 2025", status: "Pending Review", file: "Findings-Q2.pdf" },
    { id: "CD-0010", name: "Waybill – SHP-2026-00318", category: "Shipment Documents", type: "Record", related: "Shipment: SHP-2026-00318", uploadedBy: "Logistics Office", date: "Jun 17, 2025", status: "Verified", file: "WB-SHP-00318.pdf" },
    { id: "CD-0011", name: "Mining Licence – Coltan Site", category: "Licences", type: "Licence", related: "Site: Rubavu", uploadedBy: "J. Uwimana", date: "Dec 18, 2023", status: "Expired", expires: "Jun 18, 2025", file: "ML-2024-061.pdf" },
    { id: "CD-0012", name: "Environmental Permit – Gisenyi", category: "Other Documents", type: "Licence", related: "Site: Gisenyi", uploadedBy: "Lake Kivu Mining", date: "Jan 10, 2024", status: "Archived", file: "ENV-Gisenyi.pdf" },
  ] as CoDoc[],

  coActivity: [
    { id: "CA-0012", area: "verification", text: "Certificate verified for LOT-2026-00481", actor: "Jean Uwimana", date: "Jul 29, 2025 · 10:24", tag: "Verified" },
    { id: "CA-0011", area: "site", text: "Site audit completed at Nyabihu Mining Site", actor: "Michael Karemera", date: "Jul 29, 2025 · 14:20", tag: "Completed" },
    { id: "CA-0010", area: "inspection", text: "Inspection INSP-2025-1046 completed at Gisenyi Site", actor: "Aline Niyonzima", date: "Jul 29, 2025 · 08:40", tag: "Completed" },
    { id: "CA-0009", area: "verification", text: "Document returned for additional information", actor: "Jean Uwimana", date: "Jul 29, 2025 · 09:50", tag: "Pending" },
    { id: "CA-0008", area: "case", text: "Approved shipment SHP-2026-00318", actor: "Grace Niyonzima (Compliance Officer)", date: "Jul 28, 2025 · 14:32", tag: "Approved" },
    { id: "CA-0007", area: "site", text: "New facility registered: Gicumbi Storage", actor: "Jean Uwimana", date: "Jul 28, 2025 · 16:10", tag: "Info" },
    { id: "CA-0006", area: "verification", text: "Quality report approved for BATCH-2026-00126", actor: "Jean Uwimana", date: "Jul 28, 2025 · 16:15", tag: "Approved" },
    { id: "CA-0005", area: "inspection", text: "Inspection INSP-2025-1045 rescheduled for Aug 1, 2025 at Ruhango Storage", actor: "Leah Ndayisaba", date: "Jul 28, 2025 · 11:00", tag: "Info" },
    { id: "CA-0004", area: "case", text: "Closed case CC-2026-0045", actor: "Michael Karemera (Inspector)", date: "Jul 27, 2025 · 09:17", tag: "Completed" },
    { id: "CA-0003", area: "site", text: "Compliance review updated for Musanze Refinery", actor: "Leah Ndayisaba", date: "Jul 27, 2025 · 11:45", tag: "Review" },
    { id: "CA-0002", area: "document", text: "Processing Report – Musanze uploaded", actor: "J. Rwasa", date: "Jul 29, 2025 · 10:24", tag: "Verified" },
    { id: "CA-0001", area: "case", text: "Flagged LOT-2026-00472 for review", actor: "Leah Ndayisaba (Auditor)", date: "Jul 26, 2025 · 16:50", tag: "Flagged" },
  ] as CoActivity[],

  reportRuns: [
    { id: "RUN-0003", name: "Shipment Report – Jul 2025", slug: "shipment", type: "Shipment", by: "J. Uwimana", date: "Jul 29, 2025, 14:32", status: "Ready", downloads: 14 },
    { id: "RUN-0002", name: "Compliance Summary – Jul 2025", slug: "compliance", type: "Compliance", by: "D. Mutoni", date: "Jul 28, 2025, 16:15", status: "Ready", downloads: 22 },
    { id: "RUN-0001", name: "Export Report – Q2 2025", slug: "export", type: "Export", by: "P. Habimana", date: "Jul 27, 2025, 11:20", status: "Ready", downloads: 9 },
  ] as ReportRun[],
};
