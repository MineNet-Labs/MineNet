"use client";

// The mining company's workforce as recorded on-chain (SiteOperations,
// WorkforceManager, PayrollEngine), read from the subgraph. Shared by the
// miner portal's HR pages: jobs, workers, attendance, leave, payroll,
// payments and site reports.

import { useMe } from "@/components/chain/ChainUI";
import { useSubgraph } from "@/lib/subgraph";

/* ------------------------------------------------------------- enums */
// Order matches the Solidity enums; the index is the uint8 the contract takes.

/** PayrollLib.LeaveType (0 = None is not accepted). */
export const LEAVE_TYPES = ["", "Excused", "Annual", "Sick", "Maternity"] as const;
/** SiteOpsLib.ReportKind. */
export const REPORT_KINDS = ["Period", "Shift"] as const;
/** SiteOpsLib.TunnelStatus. */
export const TUNNEL_STATUSES = ["", "Active", "Inactive", "Closed"] as const;
/** SiteOpsLib.PayBasis. */
export const PAY_BASES = ["Daily", "Monthly"] as const;
/** SiteOpsLib.PayFrequency. */
export const PAY_FREQUENCIES = ["Daily", "Weekly", "Biweekly", "Monthly"] as const;
/** WorkforceLib.PaymentMethod. */
export const PAYMENT_METHODS = ["Mobile money", "Bank transfer", "Cash", "Stablecoin", "Other"] as const;
/** WorkforceLib.PaymentCategory. */
export const PAYMENT_CATEGORIES = ["Salary", "Supplier", "Contractor", "Other"] as const;

/* ------------------------------------------------------------- days */

const DAY_MS = 86_400_000;
/** "2026-12-08" → the contract's day number (Unix days, UTC). */
export const dayNumber = (date: string) => BigInt(Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS));
/** Contract day number → "2026-12-08". */
export const dayDate = (day: string | number | bigint) => new Date(Number(day) * DAY_MS).toISOString().slice(0, 10);
/** Today as "YYYY-MM-DD" (UTC, as the contracts count days). */
export const todayUtc = () => new Date().toISOString().slice(0, 10);
/**
 * Day numbers from one date to another inclusive, optionally workdays only (Mon–Fri).
 * @returns The days, in order.
 */
export function dayRange(from: string, to: string, workdaysOnly = false): bigint[] {
  const out: bigint[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d = new Date(d.getTime() + DAY_MS)) {
    if (workdaysOnly && d.getUTCDay() % 6 === 0) continue;
    out.push(BigInt(Math.floor(d.getTime() / DAY_MS)));
  }
  return out;
}

/* ------------------------------------------------------------- data */

export type HrSite = { id: string; district: string; province: string; status: string };
export type HrWorker = { id: string; wallet: string; active: boolean; daysWorked: number; lastAttendanceDay: string | null; site: { id: string } | null; staffRole: string | null };
export type HrLeave = { id: string; leaveType: string; days: string[]; reasonHash: string; status: string; requestedAt: string; decidedAt: string | null };
export type HrPeriod = { id: string; period: number; worked: number; paidLeave: number; excused: number; unexcused: number; restOvertime: number; holidayOvertime: number; gross: string; deductions: string; penalty: string; net: string; settledAt: string };
export type HrHire = {
  id: string;
  status: string;
  workerId: string;
  worker: { id: string; wallet: string; active: boolean } | null;
  site: { id: string };
  position: { id: string; title: string; basis: string; rate: string };
  contractHash: string;
  roster: number;
  owed: string;
  totalGross: string;
  totalNet: string;
  unexcusedAbsences: number;
  terminationRequested: boolean;
  submittedAt: string;
  startedAt: string | null;
  endedAt: string | null;
  leaveRequests: HrLeave[];
  periods: HrPeriod[];
};
export type HrPosition = {
  id: string;
  title: string;
  site: { id: string };
  available: number;
  requestedHeadcount: number;
  approvedHeadcount: number | null;
  basis: string;
  rate: string;
  status: string;
  filled: number;
  pending: number;
  advertClosesAt: string | null;
  advertHash: string | null;
  createdAt: string;
};
export type HrReport = { id: string; site: { id: string }; kind: string; periodStart: string; periodEnd: string; reportHash: string; status: string; findingsHash: string | null; submittedAt: string; inspectedAt: string | null; outputs: { mineralName: string; estimated: string; verified: string }[] };
export type HrPayment = { id: string; payeeId: string; worker: { id: string } | null; category: string; method: string; status: string; cashRisk: boolean; currency: string; amount: string; paymentRef: string; receiptHash: string | null; recordedAt: string };

type HrData = {
  sites: HrSite[];
  workers: HrWorker[];
  positions: HrPosition[];
  hires: HrHire[];
  siteReports: HrReport[];
  workerPayments: HrPayment[];
};

const QUERY = `query($org: String!) {
  sites(where: { organization: $org }, orderBy: registeredAt, orderDirection: desc) { id district province status }
  workers(first: 1000, where: { organization: $org }, orderBy: registeredAt, orderDirection: desc) { id wallet active daysWorked lastAttendanceDay site { id } staffRole }
  positions(first: 500, where: { site_: { organization: $org } }, orderBy: createdAt, orderDirection: desc) {
    id title site { id } available requestedHeadcount approvedHeadcount basis rate status filled pending advertClosesAt advertHash createdAt
  }
  hires(first: 1000, where: { site_: { organization: $org } }, orderBy: submittedAt, orderDirection: desc) {
    id status workerId worker { id wallet active } site { id } position { id title basis rate } contractHash roster owed totalGross totalNet
    unexcusedAbsences terminationRequested submittedAt startedAt endedAt
    leaveRequests(orderBy: requestedAt, orderDirection: desc) { id leaveType days reasonHash status requestedAt decidedAt }
    periods(orderBy: period, orderDirection: desc, first: 24) { id period worked paidLeave excused unexcused restOvertime holidayOvertime gross deductions penalty net settledAt }
  }
  siteReports(first: 300, where: { site_: { organization: $org } }, orderBy: submittedAt, orderDirection: desc) {
    id site { id } kind periodStart periodEnd reportHash status findingsHash submittedAt inspectedAt outputs { mineralName estimated verified }
  }
  workerPayments(first: 500, where: { organization: $org }, orderBy: recordedAt, orderDirection: desc) {
    id payeeId worker { id } category method status cashRisk currency amount paymentRef receiptHash recordedAt
  }
}`;

/**
 * The connected wallet's company workforce on-chain. `org` is null when the
 * wallet belongs to no company (not registered, or not staff).
 */
export function useCompanyHr() {
  const me = useMe();
  const org = me.orgId;
  const q = useSubgraph<HrData>(["company-hr", org], QUERY, { org: org ?? "" }, { enabled: Boolean(org), refetchMs: 15_000 });
  const d = q.data;
  return {
    me,
    org,
    loading: me.isLoading || (Boolean(org) && q.isLoading),
    sites: d?.sites ?? [],
    workers: d?.workers ?? [],
    positions: d?.positions ?? [],
    hires: d?.hires ?? [],
    reports: d?.siteReports ?? [],
    payments: d?.workerPayments ?? [],
    refetch: q.refetch,
  };
}

/** Short label for a worker id (bytes32): the readable text if it was made with `id("…")`-style ascii, else the hex. */
export function workerLabel(id: string) {
  const hex = id.replace(/^0x/, "");
  let text = "";
  for (let i = 0; i < hex.length; i += 2) {
    const c = parseInt(hex.slice(i, i + 2), 16);
    if (c === 0) break;
    if (c < 32 || c > 126) return `${id.slice(0, 8)}…${id.slice(-4)}`;
    text += String.fromCharCode(c);
  }
  return text || `${id.slice(0, 8)}…${id.slice(-4)}`;
}

/** Wage currency of the HR pages: Rwandan francs, registered in CurrencyManager with 0 decimals. */
export const WAGE_CURRENCY = "RWF";
/** Formats a whole-franc amount from the chain. */
export const fmtRwf = (v: string | number | bigint | null | undefined) => `RWF ${Number(v ?? 0).toLocaleString("en-US")}`;

/** A tunnel (shaft) of a company site, as indexed from period reports. */
export type HrTunnel = { id: string; tunnelId: string; tunnelName: string; status: string; site: { id: string; district: string }; updatedAt: string; lastReport: { id: string } };
/** Query for a company's tunnels; variables { org }. */
export const TUNNELS_QUERY = `query($org: String!) { tunnels(first: 500, where: { site_: { organization: $org } }, orderBy: updatedAt, orderDirection: desc) { id tunnelId tunnelName status site { id district } updatedAt lastReport { id } } }`;

/** Badge tone per tunnel status. */
export const tunnelTone: Record<string, "success" | "pending" | "neutral"> = { ACTIVE: "success", INACTIVE: "pending", CLOSED: "neutral" };

/** MineSiteRegistry SafetyMeasure, in enum order. */
export const SAFETY_MEASURES = ["Fencing", "Backfilling", "Warning signs", "Slope stabilisation", "Drainage", "Revegetation", "Security guard", "Other"] as const;
/** A company site with its minerals, as the sites pages show it. */
export type SiteFull = {
  id: string; province: string; district: string; sector: string; cell: string; village: string; latitude: number; longitude: number;
  status: string; validation: string; validUntil: string | null; lastSafetyInspectionPassed: boolean | null; lastSafetyInspectionAt: string | null; registeredAt: string;
  concession: { id: string; licence: { id: string; status: string; validUntil: string } };
  manager: { id: string } | null; hr: { id: string } | null; inspector: { id: string } | null;
  minerals: { mineralName: string; extracted: string; lotted: string; ceiling: string | null; declaredReserve: string | null; reserveVerified: boolean }[];
};
/** Query for a company's sites in full; variables { org }. */
export const SITES_QUERY = `query($org: String!) { sites(where: { organization: $org }, orderBy: registeredAt, orderDirection: desc) {
  id province district sector cell village latitude longitude status validation validUntil lastSafetyInspectionPassed lastSafetyInspectionAt registeredAt
  concession { id licence { id status validUntil } } manager { id } hr { id } inspector { id }
  minerals { mineralName extracted lotted ceiling declaredReserve reserveVerified }
} }`;
