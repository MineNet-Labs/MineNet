// Wallet connection (the MVP's identity) and the owner's payroll wallet.
// Everything here is simulated in the browser; the backend will verify the
// wallet signature, hold role approvals and move the funds on-chain.
import { MONTHS, fmtNum, today, type AppData, type PayLine } from "./data";
import { makeNotice } from "./domain";
import { DEDUCTION_PCT, rateFor } from "./people";
import { getState, nextId, update } from "./store";
import { short, workerWallet, type PortalRole, type RegistrationDetails } from "./walletData";

export * from "./walletData";

/** Records the wallet RainbowKit connected (or "" when it disconnects). */
export function setWallet(address: string, provider = "") {
  const a = address.toLowerCase();
  if (getState().walletAddress !== a) update(() => ({ walletAddress: a, walletProvider: a ? provider : "" }));
}
export const disconnectWallet = () => update(() => ({ walletAddress: "", walletProvider: "" }));

/** The role this wallet is approved for, if any. */
export const approvedRole = (s: AppData, address = s.walletAddress) => s.roleRequests.find((r) => r.address === address && r.status === "Approved");
export const pendingRole = (s: AppData, address = s.walletAddress) => s.roleRequests.find((r) => r.address === address && r.status === "Pending");

export const PORTAL: Record<PortalRole, string> = { Miner: "/miner", Buyer: "/trade", Trader: "/trade", Transporter: "/transporter", Warehouse: "/warehouse", Processor: "/supply", Refinery: "/supply", Exporter: "/supply", Insurer: "/insurer", Compliance: "/compliance", Consumer: "/market" };

/** Where a wallet goes after connecting: its portal, or the role page. */
export function homeFor(s: AppData) {
  const r = approvedRole(s);
  return r ? PORTAL[r.role] : "/register";
}

export function requestRole(v: { role: PortalRole; org: string; email: string; docs: string[]; files?: { doc: string; name: string; size: number }[]; details?: RegistrationDetails }) {
  const s = getState();
  const approved = !v.docs.length;
  const d = v.details;
  update((x) => ({
    roleRequests: [{ address: s.walletAddress, ...v, status: approved ? "Approved" : "Pending", requested: today(), welcomed: approved }, ...x.roleRequests.filter((r) => r.address !== s.walletAddress)],
    // The owner seat and company profile come from the registration.
    members: d?.contactName ? x.members.map((m) => (m.id === "M-001" ? { ...m, name: d.contactName, email: v.email } : m)) : x.members,

    org: {
      ...x.org,
      name: v.org,
      kind: d?.orgType ?? x.org.kind,
      rdbNumber: d?.regNo ?? x.org.rdbNumber,
      licence: d?.licenceNo ?? x.org.licence,
      licenceExpiry: d?.licenceExpiry ?? x.org.licenceExpiry,
      wallet: s.walletAddress,
      contact: d?.contactName ?? x.org.contact,
      email: v.email,
      phone: d?.phone ?? x.org.phone,
      address: d ? [d.address, d.city, d.country].filter(Boolean).join(", ") : x.org.address,
      status: approved ? "Validated" : "Pending",
      validatedOn: approved ? today() : "",
    },
  }));
}
/** Stands in for the authority's approval until the backend records it. */
export const approveMyRole = () =>
  update((s) => ({
    roleRequests: s.roleRequests.map((r) => (r.address === s.walletAddress ? { ...r, status: "Approved" } : r)),
    org: { ...s.org, status: "Validated", validatedOn: today() },
  }));

/** Approved but not yet sent into the portal: the next visit logs straight in. */
export const freshlyApproved = (s: AppData) => {
  const r = approvedRole(s);
  return r && !r.welcomed ? r : undefined;
};
export const markWelcomed = () => update((s) => ({ roleRequests: s.roleRequests.map((r) => (r.address === s.walletAddress ? { ...r, welcomed: true } : r)) }));

/* --------------------------------------------------------- payroll wallet */

const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const fakeTx = () => `0x${Array.from({ length: 6 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")}…${Math.floor(Math.random() * 9000 + 1000)}`;

export function fundPayroll(amount: number, source: "Wallet" | "Mobile banking" = "Wallet") {
  update((s) => ({
    payrollWallet: { ...s.payrollWallet, balance: s.payrollWallet.balance + amount, fundings: [{ id: nextId(s.payrollWallet.fundings.map((f) => f.id), "FND-", 4), amount, date: today(), tx: fakeTx(), source }, ...s.payrollWallet.fundings] },
    notices: [makeNotice(s, "payment", `RWF ${fmtNum(amount)} added to the payroll wallet from ${short(s.walletAddress) || "your wallet"}`, "/miner/payroll"), ...s.notices],
  }));
}
export const setAutoPay = (auto: boolean, payDay: number) => update((s) => ({ payrollWallet: { ...s.payrollWallet, auto, payDay } }));

/** Days from today until a date (rounded up). */
export const daysUntilDate = (d: Date) => Math.max(0, Math.ceil((d.getTime() - Date.now()) / 86_400_000));

/** The next automatic payout date from today. */
export function nextPayDate(payDay: number, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), payDay);
  if (d.getTime() < new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()) d.setMonth(d.getMonth() + 1);
  return d;
}

/** Salary lines for a month, from attendance. */
export function buildLines(s: AppData, month: string): PayLine[] {
  return s.workers
    .map((w) => {
      const days = s.attendance.filter((a) => a.workerId === w.id && a.date.startsWith(month)).reduce((n, a) => n + (a.status === "Present" || a.status === "Leave" ? 1 : a.status === "Half day" ? 0.5 : 0), 0);
      const rate = rateFor(w.category);
      const gross = Math.round(days * rate);
      const deductions = Math.round(gross * DEDUCTION_PCT);
      return { workerId: w.id, days, rate, gross, deductions, net: gross - deductions };
    })
    .filter((l) => l.days > 0);
}

/** Pays a run from the payroll wallet: each worker's net goes to their wallet. */
export function payFromWallet(runId: string, by: "auto" | "manual"): { ok: boolean; error?: string } {
  const s = getState();
  const r = s.payruns.find((x) => x.id === runId);
  if (!r || r.status === "Paid") return { ok: false, error: "Nothing to pay." };
  const total = r.lines.reduce((n, l) => n + l.net, 0);
  if (s.payrollWallet.balance < total) return { ok: false, error: `The payroll wallet holds RWF ${fmtNum(s.payrollWallet.balance)}; RWF ${fmtNum(total)} is needed.` };
  update((x) => {
    let txns = [...x.txns];
    for (const l of r.lines) {
      const w = x.workers.find((y) => y.id === l.workerId);
      txns = [{ id: nextId(txns.filter((t) => t.direction === "out").map((t) => t.id), "TXN-OUT-2511-", 3), direction: "out" as const, party: w?.name ?? l.workerId, ref: `Salary · ${monthLabel(r.month)}`, amount: l.net, currency: "RWF" as const, method: `Wallet ${short(workerWallet(l.workerId))}`, date: today(), status: "Paid" as const }, ...txns];
    }
    return {
      txns,
      payrollWallet: { ...x.payrollWallet, balance: x.payrollWallet.balance - total },
      payruns: x.payruns.map((y) => (y.id === r.id ? { ...y, status: "Paid" as const, paid: today(), by } : y)),
      notices: [makeNotice(x, "payment", `${by === "auto" ? "Pay day: " : ""}payroll ${r.id} paid from the payroll wallet, RWF ${fmtNum(total)} to ${r.lines.length} workers`, "/miner/payroll"), ...x.notices],
    };
  });
  return { ok: true };
}

/**
 * Runs on every visit (and every minute): once a month's pay day has
 * passed, its payroll is prepared from attendance and paid from the
 * payroll wallet automatically. Short of funds, the owner is told once.
 */
export function runAutoPayroll() {
  const s = getState();
  if (!s.payrollWallet.auto) return;
  const months = [...new Set(s.attendance.map((a) => a.date.slice(0, 7)))].sort();
  const now = new Date();
  for (const m of months) {
    const [y, mo] = m.split("-").map(Number);
    const due = new Date(y, mo - 1, s.payrollWallet.payDay); // pay day inside the worked month
    if (due > now) continue;
    const id = `PAY-${m}`;
    let run = getState().payruns.find((r) => r.id === id);
    if (run?.status === "Paid") continue;
    if (!run) {
      const lines = buildLines(getState(), m);
      if (!lines.length) continue;
      update((x) => ({ payruns: [{ id, month: m, status: "Approved" as const, lines, created: today() }, ...x.payruns] }));
      run = getState().payruns.find((r) => r.id === id)!;
    }
    const res = payFromWallet(id, "auto");
    if (!res.ok) {
      const text = `Pay day for ${monthLabel(m)} passed but ${res.error} Top up the payroll wallet to pay ${run.lines.length} workers.`;
      if (!getState().notices.some((n) => n.text === text)) update((x) => ({ notices: [makeNotice(x, "alert", text, "/miner/payroll"), ...x.notices] }));
      return;
    }
  }
}
