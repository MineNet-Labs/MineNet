// Drafting and proposing agreements, and publishing job adverts. Each draft can
// be saved and edited until it is sent / published.
import { makeNotice } from "./domain";
import { ROLE_AGREEMENT, inboxFor } from "./agreements";
import { today } from "./data";
import type { JobAdvert, Offtake, Position } from "./hqData";
import type { HaulContract } from "./transportData";
import { getState, nextId, update } from "./store";

type Result = { ok: boolean; id?: string; error?: string };
const fail = (error: string): Result => ({ ok: false, error });

/* ------------------------------------------------------ agreements (miner HQ) */

export type OfftakeDraft = Omit<Offtake, "id" | "status" | "signed">;

/** What still blocks sending; empty when the agreement is complete and the counterparty can receive it. */
export function sendProblems(v: OfftakeDraft): string[] {
  const s0 = getState();
  const role = v.counterpartyRole ?? "Buyer";
  const out: string[] = [];
  if (!v.buyer) out.push("Choose the counterparty.");
  if (role === "Buyer") {
    if (!v.mineral || !(v.volumeKg > 0) || !v.priceFormula.trim() || !v.incoterm || !v.payment) out.push("Fill in the mineral, volume, price formula, delivery and payment.");
  } else if ((v.terms ?? []).some((t) => !t.value.trim())) out.push("Fill in every term.");
  if (!v.from || !v.to) out.push("Set the start and end dates.");
  else if (Date.parse(v.to) <= Date.parse(v.from)) out.push("The term must end after it starts.");
  const kyc = s0.buyerKyc.find((b) => b.name === v.buyer);
  if (kyc && kyc.kyc !== "Verified") out.push(`${v.buyer}'s KYC is ${kyc.kyc.toLowerCase()}.`);
  if (s0.participants.find((p) => p.name === v.buyer)?.status === "Suspended") out.push(`${v.buyer} is suspended by its regulator.`);
  return out;
}

/**
 * Save an HQ agreement. "draft" keeps it private and editable; "signed" means
 * the Managing Director has just e-signed it: it is sent to the counterparty
 * (notified in its own portal) and goes Active once they sign too.
 */
export function saveAgreement(v: OfftakeDraft, mode: "draft" | "signed", id?: string): Result {
  const s0 = getState();
  if (!v.buyer && mode === "signed") return fail("Choose the counterparty.");
  if (mode === "signed") {
    const problems = sendProblems(v);
    if (problems.length) return fail(problems[0]);
  }
  if (id && s0.offtakes.find((o) => o.id === id)?.status !== "Draft") return fail("Only a draft can be edited.");
  const role = v.counterpartyRole ?? "Buyer";
  let out = id ?? "";
  update((s) => {
    out = id ?? nextId(s.offtakes.map((o) => o.id), "OFT-2026-", 3);
    const sent = mode === "signed";
    const row: Offtake = { ...v, id: out, status: sent ? "Awaiting counterparty signature" : "Draft", signed: { hq: sent, buyer: false }, sentOn: sent ? today() : undefined };
    const kind = v.kind ?? ROLE_AGREEMENT[role].kind;
    const inbox = sent ? inboxFor(s, role, v.buyer) : undefined;
    return {
      offtakes: id ? s.offtakes.map((o) => (o.id === id ? row : o)) : [row, ...s.offtakes],
      notices: sent
        ? [
            ...(inbox ? [{ ...makeNotice(s, "offer", `${s.org.name} signed and sent you ${kind.toLowerCase()} ${out} to review and sign`, inbox.href), audience: inbox.audience }] : []),
            makeNotice(s, "offer", `${kind} ${out} signed and sent to ${v.buyer} (${role.toLowerCase()})`, "/miner/contracts"),
            ...s.notices,
          ]
        : s.notices,
    };
  });
  return { ok: true, id: out };
}

export function deleteOfftakeDraft(id: string) {
  update((s) => ({ offtakes: s.offtakes.filter((o) => !(o.id === id && o.status === "Draft")) }));
}

/* ------------------------------------------------ hauling (transporter) */

export type HaulDraft = Omit<HaulContract, "id" | "status">;

/** The dispatcher proposes freight terms to a mining company: a draft first, then sent for the client to accept. */
export function saveHaul(v: HaulDraft, send: boolean, id?: string): Result {
  if (!v.client.trim()) return fail("Name the mining company.");
  if (send) {
    if (!v.from.trim() || !v.to.trim() || !(v.ratePerTonRwf > 0) || !(v.slaHours > 0) || !v.validFrom || !v.validTo || !v.routes.length) return fail("Fill in every term before sending it to the client.");
    if (Date.parse(v.validTo) <= Date.parse(v.validFrom)) return fail("Validity must end after it starts.");
  }
  if (id && getState().haulContracts.find((c) => c.id === id)?.status !== "Draft") return fail("Only a draft can be edited.");
  let out = id ?? "";
  update((s) => {
    out = id ?? nextId(s.haulContracts.map((c) => c.id), "HC-2026-", 3);
    const row: HaulContract = { ...v, id: out, status: send ? "Proposed" : "Draft" };
    return { haulContracts: id ? s.haulContracts.map((c) => (c.id === id ? row : c)) : [row, ...s.haulContracts] };
  });
  return { ok: true, id: out };
}

export function deleteHaulDraft(id: string) {
  update((s) => ({ haulContracts: s.haulContracts.filter((c) => !(c.id === id && c.status === "Draft")) }));
}

/* ------------------------------------------------- staffing requests (positions) */

export type PositionDraft = Pick<Position, "siteId" | "category" | "available" | "needed" | "dailyRateRwf" | "reason">;

/** Site HR asks the company for people (SiteOperations.requestPosition). */
export function requestPosition(v: PositionDraft, by: string): Result {
  if (!v.siteId || !v.category) return fail("Choose the site and the type of work.");
  if (!(v.needed > 0) || !(v.dailyRateRwf > 0) || v.available < 0) return fail("Enter how many people are needed and the daily pay.");
  if (!v.reason.trim()) return fail("Say why the site needs them.");
  let out = "";
  update((s) => {
    out = nextId(s.positions.map((p) => p.id), "POS-2026-", 3);
    const site = s.sites.find((x) => x.id === v.siteId)?.name ?? v.siteId;
    return {
      positions: [{ ...v, reason: v.reason.trim(), id: out, requestedBy: by, requested: today(), status: "Pending" as const }, ...s.positions],
      notices: [makeNotice(s, "alert", `Staffing request ${out}: ${v.needed} × ${v.category} at ${site} needs HQ approval`, "/miner/jobs"), ...s.notices],
    };
  });
  return { ok: true, id: out };
}

/** HQ approves a staffing request (possibly for fewer people) or rejects it (SiteOperations.decidePosition). */
export function decidePosition(id: string, approve: boolean, headcount: number, by: string, note = ""): Result {
  const p = getState().positions.find((x) => x.id === id);
  if (!p || p.status !== "Pending") return fail("Already decided.");
  if (p.requestedBy === by) return fail("Whoever filed a request can't approve it.");
  if (approve && !(headcount > 0 && headcount <= p.needed)) return fail(`Approve between 1 and ${p.needed} people.`);
  update((s) => ({
    positions: s.positions.map((x) => (x.id === id ? { ...x, status: approve ? ("Approved" as const) : ("Rejected" as const), approvedHeadcount: approve ? headcount : undefined, decidedBy: by, decided: today(), note: note.trim() || undefined } : x)),
  }));
  return { ok: true, id };
}

/** Openings of an approved position not yet taken by another published or draft advert. */
export function openSlots(positionId: string, exceptJobId?: string): number {
  const s = getState();
  const p = s.positions.find((x) => x.id === positionId);
  if (!p || p.status !== "Approved") return 0;
  const used = s.jobAdverts.filter((j) => j.positionId === positionId && j.id !== exceptJobId && j.status !== "Closed").reduce((n, j) => n + j.openings, 0);
  return Math.max(0, (p.approvedHeadcount ?? 0) - used);
}

/* ------------------------------------------------------------ job adverts */

export type JobDraft = Omit<JobAdvert, "id" | "status" | "publishedOn">;

/**
 * HQ / HR drafts a vacancy and publishes it: it appears on the public jobs
 * board (/jobs) so workers around the site see it, and HQ is notified.
 */
export function saveJob(v: JobDraft, publish: boolean, id?: string): Result {
  const s0 = getState();
  if (!v.title.trim() || !v.siteId) return fail("Give the job a title and a site.");
  // Only an approved staffing request can be advertised, and only up to the people it approved.
  const position = v.positionId ? s0.positions.find((p) => p.id === v.positionId) : undefined;
  if (!position || position.status !== "Approved") return fail("Choose an approved staffing request: HQ must approve the position before it can be advertised.");
  if (position.siteId !== v.siteId) return fail("The advert must be for the position's site.");
  if (v.openings > openSlots(position.id, id)) return fail(`Only ${openSlots(position.id, id)} approved opening(s) left on ${position.id}.`);
  if (publish) {
    if (!(v.openings > 0) || !(v.dailyRateRwf > 0) || !v.closes || !v.howToApply.trim() || !v.requirements.trim()) return fail("Fill in openings, pay, closing date, requirements and how to apply before publishing.");
    if (Date.parse(v.closes) < Date.parse(today())) return fail("The closing date has passed.");
    const site = s0.sites.find((x) => x.id === v.siteId);
    if (site && site.status !== "Active") return fail(`${site.name} is not active: hiring there can't be advertised.`);
  }
  const existing = id ? s0.jobAdverts.find((j) => j.id === id) : undefined;
  if (id && existing?.status !== "Draft") return fail("Only a draft can be edited.");
  let out = id ?? "";
  update((s) => {
    out = id ?? nextId(s.jobAdverts.map((j) => j.id), "JOB-2026-", 3);
    const site = s.sites.find((x) => x.id === v.siteId)?.name ?? v.siteId;
    const row: JobAdvert = { ...v, id: out, status: publish ? "Published" : "Draft", publishedOn: publish ? today() : undefined };
    return {
      jobAdverts: id ? s.jobAdverts.map((j) => (j.id === id ? row : j)) : [row, ...s.jobAdverts],
      notices: publish ? [makeNotice(s, "alert", `Job advert published: ${v.openings} × ${v.title} at ${site}, on the public jobs board`, "/miner/jobs"), ...s.notices] : s.notices,
    };
  });
  return { ok: true, id: out };
}

export const closeJob = (id: string) => update((s) => ({ jobAdverts: s.jobAdverts.map((j) => (j.id === id && j.status === "Published" ? { ...j, status: "Closed" as const } : j)) }));
export const deleteJobDraft = (id: string) => update((s) => ({ jobAdverts: s.jobAdverts.filter((j) => !(j.id === id && j.status === "Draft")) }));
