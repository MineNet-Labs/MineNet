

/** Same sidebar, different button permissions: field inspectors recommend, senior regulators give the final approval. */
export type RmbRank = "Field Inspector" | "Senior Regulator";
export type RmbInspector = { id: string; name: string; title: string; badge: string; body: "RMB" | "ITSCI"; districts: string[]; wallet: string; rank: RmbRank };

/** Report lifecycle after the field inspector submits: severe findings go to senior review first. */
export type ReportStage = "Submitted" | "Under senior review" | "Published";
export type InspectionReport = { stage: ReportStage; severe: boolean; submittedBy: string; submittedAt: number; reviewer?: string; publishedAt?: number; note?: string };

/** A field inspector's recommendation that needs the senior regulator's final approval. */
export type RecommendationKind = "Provisional suspension" | "Quarantine" | "Lift suspension" | "Reactivation";
export type Recommendation = {
  id: string;
  kind: RecommendationKind;
  siteId: string;
  /** What it concerns: the lot, directive or reactivation request. */
  ref: string;
  summary: string;
  by: string;
  at: number;
  inspectionId?: string;
  status: "Pending" | "Approved" | "Rejected";
  decision?: { by: string; at: number; note: string };
  /** Arguments replayed when the senior regulator approves. */
  payload: Record<string, unknown>;
};

/** Approved Mine Development Plan and REMA environmental certificate per site. */
export type Permit = { siteId: string; mdp: { number: string; approved: string; expires: string }; eia: { number: string; expires: string } };

export type ReactivationStatus = "Pending" | "Approved" | "Rejected";
export type Reactivation = {
  id: string;
  siteId: string;
  at: number;
  by: string;
  reason: string;
  docs: { kind: "EIA certificate" | "RMB letter" | "Mine plan" | "Remediation evidence"; number: string; issued: string; expires?: string; file: string }[];
  /** Physical re-inspection: MineSiteRegistry.inspectSafety on the dormant site. */
  safety?: { at: number; by: string; passed: boolean; note: string };
  status: ReactivationStatus;
  decision?: { by: string; at: number; reason?: string; txHash: string };
};

export type ChecklistAnswer = "pass" | "fail" | "na";
export type InspectionType = "Routine quarterly" | "Spot check" | "Re-inspection" | "Incident follow-up";
export type FieldStatus = "Scheduled" | "In progress" | "Completed";
export type FieldInspection = {
  id: string;
  siteId: string;
  type: InspectionType;
  /** Epoch ms of the planned visit. */
  due: number;
  inspector: string;
  status: FieldStatus;
  /** Unannounced visits are not shown to the operator before they happen. */
  announced: boolean;
  answers: Record<string, ChecklistAnswer>;
  readings: { gasPpm?: number; o2Pct?: number; dischargePh?: number };
  notes: string;
  completedAt?: number;
  reportHash?: string;
  offline?: boolean;
  /** Set when the field inspector submits; seed reports without it count as published. */
  report?: InspectionReport;
};

export type DirectiveKind = "Compliance directive" | "Fine" | "Provisional suspension";
export type DirectiveStatus = "Open" | "Remediation submitted" | "Verified" | "Fix rejected";
export type Directive = {
  id: string;
  siteId: string;
  kind: DirectiveKind;
  finding: string;
  required: string;
  inspectionId?: string;
  issuedAt: number;
  dueAt: number;
  amountRwf?: number;
  by: string;
  status: DirectiveStatus;
  evidence: { at: number; by: string; text: string; file?: string }[];
  /** Suspensions only: the physical re-inspection made after the order (MineSiteRegistry.inspectSafety). */
  safety?: { at: number; by: string; passed: boolean; note: string };
  decision?: { by: string; at: number; note: string; txHash: string };
  txHash: string;
};

export type QuarantineReason = "Untagged ore" | "Origin fraud / mixing" | "Licence / cap violation";
export type Quarantine = { id: string; lotId: string; siteId: string; reason: QuarantineReason; detail: string; at: number; by: string; status: "Frozen" | "Lifted"; liftedAt?: number; note?: string; txHash: string };

export type TagBatch = { id: string; siteId: string; mineral: string; from: number; count: number; used: number; issuedAt: number; agent: string; prefix: string };

export type TechRole = "Mining Engineer" | "Geologist" | "HSE Officer" | "Licensed Blaster";
export type SiteWorkforce = {
  siteId: string;
  tech: { role: TechRole; name?: string; cert?: string; certExpires?: string }[];
  rssbPct: number;
  insurancePct: number;
  minorsFound: number;
  ageChecked: number;
  underground: number;
  surface: number;
};

export type IncidentReview = { incidentId: string; rootCause?: string; medical?: string; signedOff?: { by: string; at: number } };

/** Records the company anchored on-chain. `payload` is what their database shows today. */
export type Anchor = { id: string; kind: "Production total" | "Tag transfer" | "Safety log"; ref: string; siteId: string; payload: string; anchoredHash: string; at: number };

export type RmbAction = "Inspection filed" | "Report published" | "Recommendation" | "Recommendation rejected" | "Directive" | "Fine" | "Suspension" | "Suspension lifted" | "Fix rejected" | "Quarantine" | "Quarantine lifted" | "Reactivation approved" | "Reactivation rejected" | "Incident closed" | "Ledger verified" | "Site validated";
export type RmbLog = { id: string; at: number; action: RmbAction; ref: string; siteId: string; by: string; note: string; txHash: string };

/* --------------------------------------------------------------- constants */

export const RMB_AUDIENCE = "regulator";
export const REQUIRED_TECH: TechRole[] = ["Mining Engineer", "Geologist", "HSE Officer", "Licensed Blaster"];
export const ROYALTY_RATE: Record<string, number> = { Gold: 0.06, Coltan: 0.04, Tantalum: 0.04, Cassiterite: 0.04, Tin: 0.04, Wolframite: 0.04 };
/** Reference price per kg (USD) used for royalty estimates in the demo. */
export const REF_PRICE: Record<string, number> = { Gold: 62000, Coltan: 45, Tantalum: 160, Cassiterite: 18, Tin: 26, Wolframite: 14 };

export const CHECKLIST: { section: "Underground & pit safety" | "Environmental compliance"; items: { id: string; label: string }[] }[] = [
  {
    section: "Underground & pit safety",
    items: [
      { id: "timber", label: "Tunnel timbering and roof supports in place" },
      { id: "vent", label: "Ventilation working; airflow at the face" },
      { id: "gas", label: "Gas and oxygen levels within limits" },
      { id: "magazine", label: "Explosives magazine locked, logged, licensed blaster present" },
      { id: "ppe", label: "PPE worn (helmet, lamp, boots, self-rescuer)" },
      { id: "egress", label: "Second means of escape and emergency plan" },
    ],
  },
  {
    section: "Environmental compliance",
    items: [
      { id: "tailings", label: "Tailings stored and contained" },
      { id: "ponds", label: "Sedimentation ponds maintained" },
      { id: "discharge", label: "Water discharge clear and within pH limits" },
      { id: "rehab", label: "Land rehabilitation on schedule" },
    ],
  },
];

export const regulatorSeed = {
  /** The signed-in regulator seat. */
  rmbInspectors: [{ id: "RMB-INS-001", name: "RMB regulator", title: "Regulator", badge: "", body: "RMB", districts: [], wallet: "", rank: "Senior Regulator" }] as RmbInspector[],
  rmbSessionId: "RMB-INS-001",
  rmbRecommendations: [] as Recommendation[],

  permits: [] as Permit[],

  reactivations: [] as Reactivation[],

  fieldInspections: [] as FieldInspection[],

  directives: [] as Directive[],

  quarantines: [] as Quarantine[],

  tagBatches: [] as TagBatch[],

  siteWorkforce: [] as SiteWorkforce[],

  incidentReviews: [] as IncidentReview[],

  anchors: [] as Anchor[],

  rmbLog: [] as RmbLog[],

  /** Royalties the operator declared and paid, per site and mineral (USD). */
  royaltiesPaid: [] as { siteId: string; mineral: string; paidUsd: number }[],
};
