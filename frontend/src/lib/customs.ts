// Customs officer (RRA): automatic checks and decisions on export declarations.
//
// Protocol mapping (SupplyChain customs checkpoints, customsStatus None → Declared → Released → Exited):
// - CustomsDeclared: filed by the exporter's assigned clearing agent (FILE_CUSTOMS); the contract requires the
//   certificates in customsRequiredCerts (RMB export permit, ICGLR) to be valid in CertificateRegistry.
// - CustomsReleased ("Approve export clearance", anchored as ExportCleared): a REGULATOR, or an oracle account of
//   the customs authority organisation (RRA). Refused on-chain while the lot is frozen.
// - BorderExit: final custody sign-off when the carrier takes the cargo out (customsStatus Exited), recorded by the
//   customs authority itself or the exporter's clearing agent. Refused while the lot is frozen or held.
// - Customs_Hold_Flag → SupplyChain.placeCustomsHold / liftCustomsHold: only the customs authority places and lifts
//   it, and while it stands the contract refuses release and exit. Physical inspections, customs holds and
//   seizures all use it; a seizure is also referred to RMB, which can freeze the lot (LotPassport.freezeLot).

import { makeEvent, makeNotice } from "./domain";
import { fmtNum, today, type AppData, type Notice } from "./data";
import { simHash } from "./chain";
import { getState, nextId, update } from "./store";
import { EXPORT_DOCS, type ExportDecl } from "./supplyData";
import { SUPPLY_AUDIENCE } from "./supply";
import { RMB_AUDIENCE, regStatus } from "./regulator";
import { CUSTOMS_AUDIENCE, UNDERVALUE, VALUATION_USD, type CertKind, type CustomsAction, type CustomsCase, type Hold } from "./customsData";

export * from "./customsData";

export const customsMe = (s: AppData) => s.customsOfficers.find((o) => o.id === s.customsSessionId) ?? s.customsOfficers[0];
export const caseOf = (s: AppData, declId: string) => s.customsCases.find((c) => c.declId === declId);
export const nowMs = () => Date.now();

/** Weighbridge vs declared net weight at the border: up to 0.5% passes, the contract refuses above 2%. */
export const WEIGHT_OK = 0.005;
export const WEIGHT_MAX = 0.02;

export type Stage = "New" | "Under review" | "Documents requested" | "Physical inspection" | "On hold" | "Seized" | "Cleared" | "Exported";
export function stageOf(d: ExportDecl, c?: CustomsCase): Stage {
  if (c?.exit || d.status === "Exported") return "Exported";
  if (c?.release || d.status === "Cleared") return "Cleared";
  if (c?.hold && !c.hold.result?.passed) return c.hold.kind === "Seizure" ? "Seized" : c.hold.kind === "Physical inspection" ? "Physical inspection" : "On hold";
  if (d.status === "Requires Action") return "Documents requested";
  if (d.status === "Under Review") return "Under review";
  return "New";
}
export const OPEN_STAGES: Stage[] = ["New", "Under review", "Physical inspection", "On hold", "Documents requested"];

export const valuationUsd = (d: ExportDecl) => Math.round(d.qtyKg * (VALUATION_USD[d.mineral] ?? 0));
export const isExpired = (date?: string) => !!date && Date.parse(date) < Date.now();

/* ------------------------------------------------------------ auto-checks */

export type CheckState = "ok" | "warn" | "fail";
export type Check = { label: string; state: CheckState; note: string; group: "Documents" | "Certificates" | "Chain of custody" | "Tax & royalty" };
const ck = (group: Check["group"], label: string, state: CheckState, note: string): Check => ({ group, label, state, note });

/** The smart-contract style auto-check plus the officer's own verifications. */
export function customsChecks(s: AppData, d: ExportDecl, c?: CustomsCase): Check[] {
  const out: Check[] = [];
  const missing = EXPORT_DOCS.filter((k) => !d.docs[k]);
  out.push(ck("Documents", "Export file complete", missing.length ? "fail" : "ok", missing.length ? `Missing: ${missing.join(", ")}.` : "Commercial invoice, packing list, origin, ICGLR, assay and RMB permit attached."));
  if (!c) return [...out, ck("Chain of custody", "Customs file", "fail", "No customs case for this declaration.")];

  for (const kind of ["RMB export permit", "ICGLR regional certificate", "Assay certificate"] as CertKind[]) {
    const cert = c.certs.find((x) => x.kind === kind);
    if (!cert) out.push(ck("Certificates", kind, "fail", "Not provided."));
    else if (isExpired(cert.expires)) out.push(ck("Certificates", kind, "fail", `${cert.number} expired ${cert.expires}.`));
    else out.push(ck("Certificates", kind, cert.verified?.ok ? "ok" : "warn", `${cert.number}${cert.expires ? `, valid until ${cert.expires}` : ""}${cert.grade ? `, ${cert.grade}% grade` : ""}${cert.verified ? " · verified against the registry" : " · not yet verified against the registry"}.`));
  }

  const site = s.sites.find((x) => x.id === c.siteId);
  const status = site ? regStatus(s, c.siteId) : "Unknown";
  out.push(ck("Chain of custody", "Licensed origin", status === "Active" ? "ok" : "fail", site ? `${site.name} (${site.district}), licence ${site.licence}: ${String(status).toLowerCase()}.` : "Origin site not found in the registry."));
  const frozen = s.quarantines.some((q) => q.lotId === d.lotId && q.status === "Frozen");
  const qhold = s.lotChecks.some((q) => q.lotId === d.lotId && q.status === "On hold");
  out.push(ck("Chain of custody", "No active flags", frozen || qhold ? "fail" : "ok", frozen ? "Regulatory_Quarantine_Flag: RMB has frozen this lot; the contract refuses release and exit." : qhold ? "Internal_Quality_Hold: the company's inspector holds this lot." : "No Internal_Quality_Hold and no Regulatory_Quarantine_Flag."));
  if (!c.tagScan) out.push(ck("Chain of custody", "Tags scanned at the border", "fail", `${c.tags.length} ITSCI / RMTS tags to scan.`));
  else {
    const unknown = c.tagScan.scanned.filter((t) => !c.tags.includes(t));
    const missingTags = c.tags.filter((t) => !c.tagScan!.scanned.includes(t));
    out.push(ck("Chain of custody", "Tags match the declaration", unknown.length || missingTags.length ? "fail" : "ok", unknown.length || missingTags.length ? `${missingTags.length} declared tag(s) not found, ${unknown.length} unknown tag(s) on the cargo.` : `All ${c.tags.length} tags scanned and registered to ${d.lotId}.`));
    const v = (c.tagScan.netKg - d.qtyKg) / d.qtyKg;
    out.push(ck("Chain of custody", "Net weight matches declaration", Math.abs(v) > WEIGHT_MAX ? "fail" : Math.abs(v) > WEIGHT_OK ? "warn" : "ok", `${fmtNum(c.tagScan.netKg, 1)} kg weighed vs ${fmtNum(d.qtyKg, 1)} kg declared (${v >= 0 ? "+" : ""}${(v * 100).toFixed(2)}%).`));
  }

  out.push(ck("Tax & royalty", "Mineral royalty paid (RMB)", d.royaltyPaid ? "ok" : "fail", d.royaltyPaid ? "Royalty receipt on file." : "Royalty not paid."));
  out.push(ck("Tax & royalty", "RRA payment receipt", c.rra.receipt ? "ok" : "fail", c.rra.receipt ? `${c.rra.receipt} for declaration ${c.rra.declNo}.` : `No receipt for declaration ${c.rra.declNo}.`));
  const val = valuationUsd(d);
  out.push(ck("Tax & royalty", "Declared value vs RRA valuation", d.valueUsd < val * UNDERVALUE ? "warn" : "ok", `USD ${fmtNum(d.valueUsd)} declared, USD ${fmtNum(val)} valuation (assay grade × reference price).`));
  if (c.hold && !c.hold.result?.passed) out.push(ck("Chain of custody", "No customs hold", "fail", `${c.hold.kind}: ${c.hold.reason}`));
  return out;
}
export const hasFail = (c: Check[]) => c.some((x) => x.state === "fail");

/* ----------------------------------------------------------------- plumbing */

const tx = (ref: string, at: number) => simHash(`rra|${ref}|${at}`);
const supplyNotice = (s: AppData, text: string): Notice => ({ ...makeNotice(s, "custody", text, "/supply/export"), audience: SUPPLY_AUDIENCE });

function apply(declId: string, action: CustomsAction, note: string, patch: (c: CustomsCase) => Partial<CustomsCase>, opts: { status?: ExportDecl["status"]; notify?: string; rmb?: string; event?: string } = {}) {
  const s0 = getState();
  const me = customsMe(s0);
  const at = Date.now();
  update((s) => {
    const d = s.declarations.find((x) => x.id === declId)!;
    const id = nextId(s.customsLog.map((l) => l.id), "CLG-", 4);
    const out: Partial<AppData> = {
      customsCases: s.customsCases.map((c) => (c.declId === declId ? { ...c, ...patch(c) } : c)),
      customsLog: [{ id, at, action, declId, lotId: d.lotId, by: me.name, note, txHash: tx(`${declId}-${action}`, at) }, ...s.customsLog],
      scActivity: [{ id: nextId(s.scActivity.map((a) => a.id), "ACT-", 4), area: "export" as const, text: `Customs: ${action.toLowerCase()} on ${declId}`, date: `${today()} · ${new Date().toTimeString().slice(0, 5)}` }, ...s.scActivity],
    };
    if (opts.status) out.declarations = s.declarations.map((x) => (x.id === declId ? { ...x, status: opts.status! } : x));
    const notices: Notice[] = [];
    if (opts.notify) notices.push(supplyNotice(s, opts.notify));
    if (opts.rmb) notices.push({ ...makeNotice(s, "alert", opts.rmb, "/regulator/traceability"), audience: RMB_AUDIENCE });
    if (opts.notify && s.lots.some((l) => l.id === d.lotId)) notices.push(makeNotice(s, "custody", opts.notify, `/miner/mineral-lots/${d.lotId}`));
    if (notices.length) out.notices = [...notices, ...s.notices];
    if (opts.event && s.lots.some((l) => l.id === d.lotId)) out.events = [...s.events, makeEvent(s, d.lotId, "In transit", me.name, "Customs officer", opts.event)];
    return out;
  });
}

/* ------------------------------------------------------------------ actions */

export const startReview = (declId: string) => apply(declId, "Under review", "Declaration taken for review.", () => ({}), { status: "Under Review", notify: `Customs started reviewing ${declId}.` });

export function requestDocuments(declId: string, docs: string[], note: string) {
  apply(declId, "Documents requested", `${docs.join(", ") || "Correction"}: ${note}`, () => ({ requested: { docs, note, at: Date.now() } }), { status: "Requires Action", notify: `Customs needs documents for ${declId}: ${note}` });
}

export function placeHold(declId: string, kind: Hold["kind"], reason: string) {
  const me = customsMe(getState());
  const d = getState().declarations.find((x) => x.id === declId)!;
  apply(declId, kind === "Seizure" ? "Seizure" : kind === "Physical inspection" ? "Physical inspection" : "Customs hold", reason, () => ({ hold: { kind, reason, at: Date.now(), by: me.name } }), {
    status: "Under Review",
    notify: kind === "Physical inspection" ? `${declId} selected for physical inspection at the border.` : `Customs ${kind === "Seizure" ? "seized" : "placed a hold on"} ${declId}: ${reason}`,
    rmb: kind === "Seizure" ? `Customs seized ${d.lotId} (${declId}): ${reason}. Consider a regulatory quarantine.` : undefined,
  });
}

/** Physical inspection result, or releasing a customs hold. A seizure is only closed by RMB. */
export function resolveHold(declId: string, passed: boolean, note: string) {
  apply(declId, passed ? "Hold released" : "Inspection failed", note, (c) => ({ hold: c.hold ? { ...c.hold, result: { passed, note, at: Date.now() } } : undefined }), { notify: passed ? `Customs hold on ${declId} released.` : `${declId} failed physical inspection: ${note}` });
}

export function verifyCert(declId: string, kind: CertKind) {
  const me = customsMe(getState());
  const c = caseOf(getState(), declId)!;
  const cert = c.certs.find((x) => x.kind === kind)!;
  const ok = !isExpired(cert.expires);
  apply(declId, "Certificate verified", `${kind} ${cert.number}: ${ok ? "valid in CertificateRegistry" : "expired"}.`, (x) => ({ certs: x.certs.map((y) => (y.kind === kind ? { ...y, verified: { by: me.name, at: Date.now(), ok } } : y)) }));
  return ok;
}

export function recordScan(declId: string, scanned: string[], grossKg: number, netKg: number) {
  const me = customsMe(getState());
  apply(declId, "Tags scanned", `${scanned.length} tags · gross ${fmtNum(grossKg, 1)} kg · net ${fmtNum(netKg, 1)} kg.`, () => ({ tagScan: { at: Date.now(), by: me.name, scanned, grossKg, netKg } }));
}

export function verifyReceipt(declId: string, receipt: string) {
  apply(declId, "Receipt verified", `RRA receipt ${receipt}.`, () => ({ rra: { ...caseOf(getState(), declId)!.rra, receipt, receiptAt: Date.now() } }));
}

/** CustomsReleased: every check must pass; refused on-chain while the lot is frozen. */
export function clearExport(declId: string) {
  const s = getState();
  const d = s.declarations.find((x) => x.id === declId);
  const c = caseOf(s, declId);
  if (!d || !c) return { ok: false, error: "Unknown declaration." };
  if (hasFail(customsChecks(s, d, c))) return { ok: false, error: "Some checks failed. Hold it or request documents." };
  const me = customsMe(s);
  const at = Date.now();
  apply(declId, "Export cleared", "CustomsReleased anchored (ExportCleared): tags, weight, certificates and payments verified.", () => ({ release: { at, by: me.name, txHash: tx(`${declId}-rel`, at) } }), { status: "Cleared", notify: `${declId} is cleared for export. Book the carrier for border exit.` });
  return { ok: true };
}

/** BorderExit: the cargo leaves Rwanda and custody moves to the international carrier. */
export function borderExit(declId: string, v: { seal: string; transportDoc: string; carrier: string; vehicle: string }) {
  const s = getState();
  const c = caseOf(s, declId);
  const d = s.declarations.find((x) => x.id === declId);
  if (!c?.release || !d) return { ok: false, error: "Clear the export first." };
  if (s.quarantines.some((q) => q.lotId === d.lotId && q.status === "Frozen")) return { ok: false, error: "The lot is frozen by RMB; the contract refuses the exit." };
  const me = customsMe(s);
  const at = Date.now();
  apply(declId, "Border exit", `${v.transportDoc} · ${v.carrier} ${v.vehicle} · seal ${v.seal} · ${c.exitPoint}.`, () => ({ exit: { at, by: me.name, ...v, txHash: tx(`${declId}-exit`, at) } }), {
    status: "Exported",
    notify: `${d.lotId} left Rwanda via ${c.exitPoint} (${v.transportDoc}, ${v.carrier}). Status: Cleared_And_Exported.`,
    event: `Cleared and exported via ${c.exitPoint}: ${v.transportDoc}, ${v.carrier} ${v.vehicle}, customs seal ${v.seal}. Custody: ${v.carrier}.`,
  });
  return { ok: true };
}

/** Declarations filed in the supply portal get a customs file the first time an officer opens them. */
export function ensureCase(declId: string) {
  if (caseOf(getState(), declId)) return;
  if (!getState().declarations.some((x) => x.id === declId)) return;
  update((s) => {
    const d = s.declarations.find((x) => x.id === declId)!;
    const lot = s.lots.find((l) => l.id === d.lotId);
    const n = declId.slice(-4);
    return {
      customsCases: [
        ...s.customsCases,
        {
          declId,
          siteId: lot?.siteId ?? "",
          exitPoint: customsMe(s).station,
          bags: Math.max(1, Math.round(d.qtyKg / 50)),
          tags: s.lotChecks.find((q) => q.lotId === d.lotId)?.tags ?? [],
          grossKg: Math.round(d.qtyKg * 1.02 * 10) / 10,
          certs: [
            ...(d.docs["RMB export permit"] ? [{ kind: "RMB export permit" as const, number: `RMB/EXP/2026-${n}`, issuer: "Rwanda Mines, Petroleum & Gas Board", issued: today() }] : []),
            ...(d.docs["ICGLR regional certificate"] ? [{ kind: "ICGLR regional certificate" as const, number: `RW-ICGLR-2026-${n}`, issuer: "ICGLR Regional Certification Mechanism (RMB)", issued: today() }] : []),
            ...(d.docs["Assay certificate"] ? [{ kind: "Assay certificate" as const, number: `ASY-2026-${n}`, issuer: "RMB laboratory, Kigali", issued: today() }] : []),
          ],
          rra: { declNo: `C 2026 00${n}` },
        },
      ],
      notices: [{ ...makeNotice(s, "custody", `New export declaration ${declId} to clear`, `/customs/consignments?id=${declId}`), audience: CUSTOMS_AUDIENCE }, ...s.notices],
    };
  });
}
