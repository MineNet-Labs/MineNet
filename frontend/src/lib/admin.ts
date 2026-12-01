// Admin actions on MineNetRegistry, simulated in the browser until the contracts
// are connected. Each one maps to an admin-only registry function.
import { simHash, type Notice } from "./chain";
import type { AppData } from "./data";
import { getState, nextId, update } from "./store";
import {
  ADMIN_AUDIENCE,
  ROLE_INFO,
  orgName,
  type AdminAction,
  type AdminLog,
  type AdminSigner,
  type ProtocolRole,
  type RegOrgId,
} from "./adminData";

export * from "./adminData";

type Result = { ok: boolean; error?: string };
const fail = (error: string): Result => ({ ok: false, error });

export const adminMe = (s: AppData): AdminSigner => s.adminSigners.find((x) => x.id === s.adminSessionId) ?? s.adminSigners[0];

const today = () => new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
const logRow = (s: AppData, action: AdminAction, ref: string, note: string, at: number): AdminLog => ({
  id: nextId(s.adminLog.map((l) => l.id), "ADM-", 4),
  at,
  action,
  ref,
  by: adminMe(s).name,
  note,
  txHash: simHash(`admin|${ref}|${at}`),
});
const notice = (s: AppData, kind: Notice["kind"], text: string, href: string): Notice => ({
  id: nextId(s.adminNotices.map((n) => n.id), "AN-", 4),
  kind,
  text,
  href,
  date: today(),
  read: false,
  audience: ADMIN_AUDIENCE,
});

const isWallet = (w: string) => /^0x[0-9a-fA-F]{40}$/.test(w.trim());

/**
 * `onboard(account, REGULATOR, orgId, appointmentHash, termEnds)`: only the admin creates regulators, and
 * every regulator belongs to one regulator institution.
 */
export function onboardRegulator(v: { orgId: RegOrgId; name: string; title: string; wallet: string; appointment: string; termEnds: number }): Result {
  const s0 = getState();
  if (!v.name.trim() || !v.title.trim() || !v.appointment.trim()) return fail("Fill in the name, title and appointment letter.");
  if (!isWallet(v.wallet)) return fail("Enter a full wallet address (0x followed by 40 hex characters).");
  const w = v.wallet.trim().toLowerCase();
  if (s0.regulators.some((r) => r.wallet.toLowerCase() === w && r.status === "Active")) return fail("This wallet is already a regulator.");
  if (s0.participants.some((p) => p.wallet.toLowerCase() === w)) return fail("This wallet belongs to a participant organisation; a regulator needs its own account.");
  if (v.termEnds <= Date.now()) return fail("The term must end in the future.");
  const at = Date.now();
  update((s) => {
    const id = nextId(s.regulators.map((r) => r.id), "REG-", 3);
    return {
      regulators: [{ id, name: v.name.trim(), title: v.title.trim(), orgId: v.orgId, wallet: v.wallet.trim(), appointment: v.appointment.trim(), termEnds: v.termEnds, onboarded: at, status: "Active" as const }, ...s.regulators],
      adminLog: [logRow(s, "Regulator onboarded", id, `${v.name.trim()} onboarded for ${v.orgId} as ${v.title.trim()}.`, at), ...s.adminLog],
      adminNotices: [notice(s, "licence", `${v.name.trim()} is now a ${v.orgId} regulator.`, `/admin/regulators?q=${id}`), ...s.adminNotices],
    };
  });
  return { ok: true };
}

/** `updateLicence(account, appointmentHash, termEnds)`: a renewed appointment letter. */
export function renewRegulator(id: string, appointment: string, termEnds: number): Result {
  const r = getState().regulators.find((x) => x.id === id);
  if (!r || r.status !== "Active") return fail("Only an active regulator can be renewed.");
  if (!appointment.trim()) return fail("Enter the renewed appointment letter reference.");
  if (termEnds <= Date.now()) return fail("The new term must end in the future.");
  const at = Date.now();
  update((s) => ({
    regulators: s.regulators.map((x) => (x.id === id ? { ...x, appointment: appointment.trim(), termEnds } : x)),
    adminLog: [logRow(s, "Term renewed", id, `${r.name} (${r.orgId}) term renewed to ${new Date(termEnds).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}.`, at), ...s.adminLog],
  }));
  return { ok: true };
}

/** `revokeRole(REGULATOR, account)`: the account loses every regulator action at once. */
export function revokeRegulator(id: string, reason: string): Result {
  const r = getState().regulators.find((x) => x.id === id);
  if (!r || r.status !== "Active") return fail("Already revoked.");
  if (!reason.trim()) return fail("Give a reason.");
  const at = Date.now();
  update((s) => ({
    regulators: s.regulators.map((x) => (x.id === id ? { ...x, status: "Revoked" as const } : x)),
    adminLog: [logRow(s, "Regulator revoked", id, `${r.name} (${r.orgId}): ${reason.trim()}`, at), ...s.adminLog],
  }));
  return { ok: true };
}

/** `setRoleAuthority(role, orgId)`: which regulator institution licenses a role (null = admin only). */
export function setRoleAuthority(role: ProtocolRole, authority: RegOrgId | null): Result {
  if (role === "REGULATOR") return fail("The REGULATOR role can't be delegated: only the admin creates regulators.");
  const at = Date.now();
  update((s) => ({
    roleConfig: s.roleConfig.map((c) => (c.role === role ? { ...c, authority } : c)),
    adminLog: [logRow(s, "Authority set", role, authority ? `${role} licensing set to ${authority} (${orgName(authority)}).` : `${role} licensing returned to the admin.`, at), ...s.adminLog],
  }));
  return { ok: true };
}

/** `setParticipantRole(role, enabled)`: retiring a role removes every action from the accounts holding it. */
export function setRoleEnabled(role: ProtocolRole, enabled: boolean): Result {
  if (role === "REGULATOR" && !enabled) return fail("The REGULATOR role can't be retired.");
  const at = Date.now();
  update((s) => ({
    roleConfig: s.roleConfig.map((c) => (c.role === role ? { ...c, enabled } : c)),
    adminLog: [logRow(s, enabled ? "Role enabled" : "Role retired", role, enabled ? `${ROLE_INFO[role].label} role enabled.` : `${ROLE_INFO[role].label} role retired: holders lose every action.`, at), ...s.adminLog],
  }));
  return { ok: true };
}

/* ------------------------------------------------------- network activity */

export type ActivitySource = "Admin" | "Regulators" | "Inspectors" | "Supply chain";
/** `role`: the role of whoever performed the action (Admin, Regulator, Miner, Transporter…). */
export type Activity = { id: string; at: number; source: ActivitySource; role: string; action: string; ref: string; by: string; note: string; txHash: string };

/** Lot events record free-text roles; map them onto the protocol's role names. */
const ROLE_ALIASES: Record<string, string> = {
  Receiver: "Warehouse",
  "Customs officer": "Customs",
  Seller: "Miner",
  Trader: "Buyer",
  Exporter: "Buyer",
  Smelter: "Refinery",
  "Site manager": "Miner",
  HQ: "Miner",
};
export const actorRole = (raw: string) => ROLE_ALIASES[raw] ?? raw;

/** Every on-chain action across the protocol, newest first. */
export function networkActivity(s: AppData): Activity[] {
  const rows: Activity[] = [
    ...s.adminLog.map((l) => ({ id: l.id, at: l.at, source: "Admin" as const, role: "Admin", action: l.action, ref: l.ref, by: l.by, note: l.note, txHash: l.txHash })),
    ...s.rmbLog.map((l) => ({ id: l.id, at: l.at, source: "Regulators" as const, role: "Regulator", action: l.action, ref: l.ref, by: l.by, note: l.note, txHash: l.txHash })),
    ...s.inspLog.map((l) => ({ id: l.id, at: l.at, source: "Inspectors" as const, role: "Inspector", action: `${l.subject} ${l.action.toLowerCase()}`, ref: l.ref, by: l.by, note: l.reason ?? "", txHash: l.txHash })),
    ...s.events.map((e) => ({ id: e.id, at: Date.parse(e.date) || 0, source: "Supply chain" as const, role: actorRole(e.role), action: e.kind, ref: e.lotId, by: e.actor, note: e.detail, txHash: e.hash })),
  ];
  return rows.sort((a, b) => b.at - a.at);
}

/** Actions per day for the last `days` days, oldest first. */
export function activityByDay(rows: Activity[], days = 14) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: days }, (_, i) => {
    const from = start.getTime() - (days - 1 - i) * 86_400_000;
    const to = from + 86_400_000;
    return {
      label: new Date(from).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: rows.filter((r) => r.at >= from && r.at < to).length,
    };
  });
}
