// HQ actions on lots the company inspector has already cleared.
import { LOT_STATUS_LABEL, today } from "./data";
import { makeEvent } from "./domain";
import { getState, update } from "./store";

type Result = { ok: boolean; error?: string };

/**
 * HQ records the final laboratory assay of an inspected lot (step 3 of the site →
 * inspector → HQ flow). On-chain this anchors the lab certificate's hash on the
 * passport (LotPassport.anchorDocument): the lot's grade stays the one the
 * independent inspector attested, so the lab result is kept beside it.
 */
export function recordAssay(lotId: string, grade: number, lab: string, certificate: string, by: string): Result {
  const lot = getState().lots.find((l) => l.id === lotId);
  if (!lot) return { ok: false, error: "Lot not found." };
  if (lot.status !== "Verified") return { ok: false, error: `Only an inspected lot can be assayed (this one is ${LOT_STATUS_LABEL[lot.status].toLowerCase()}).` };
  if (!(grade > 0 && grade <= 100)) return { ok: false, error: "Enter a grade between 0 and 100%." };
  if (!lab.trim() || !certificate.trim()) return { ok: false, error: "Enter the laboratory and the certificate number." };
  update((s) => ({
    lots: s.lots.map((l) => (l.id === lotId ? { ...l, labAssay: { grade, lab: lab.trim(), certificate: certificate.trim(), date: today() } } : l)),
    events: [...s.events, makeEvent(s, lotId, "Assayed", by, "HQ", `${lab.trim()} certificate ${certificate.trim()} anchored: ${grade}% (inspected grade ${lot.grade}%)`)],
  }));
  return { ok: true };
}
