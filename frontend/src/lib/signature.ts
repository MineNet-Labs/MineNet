// Signing actions: hashing, verification codes, saving marks and stamps, and the
// signature audit record anchored for every signed document.

import { simHash } from "./data";
import { update } from "./store";
import type { SignatureMark, SignatureRecord, StampSetup } from "./signatureData";

export * from "./signatureData";

/** SHA-256 of a text, hex-encoded (Web Crypto). */
export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Short code printed under the stamp and in the QR: hash-bound, so it cannot be reused on another document. */
export function verificationCode(hash: string, at: number) {
  const t = at.toString(36).toUpperCase().slice(-4);
  return `MN-${hash.slice(0, 4).toUpperCase()}-${hash.slice(-4).toUpperCase()}-${t}`;
}

/** Browser and OS, for the audit stamp. */
export function deviceLabel() {
  if (typeof navigator === "undefined") return "Unknown device";
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown OS";
  return `${browser} on ${os}`;
}

export function saveSignatureMark(signerKey: string, mark: SignatureMark | null) {
  update((s) => {
    const next = { ...s.signatureMarks };
    if (mark) next[signerKey] = mark;
    else delete next[signerKey];
    return { signatureMarks: next };
  });
}

export function saveOrgStamp(orgKey: string, stamp: StampSetup) {
  update((s) => ({ orgStamps: { ...s.orgStamps, [orgKey]: stamp } }));
}

const anchor = (r: Pick<SignatureRecord, "code" | "docHash" | "at">) => simHash(`sig|${r.code}|${r.docHash}|${r.at}`);

export function recordSignature(rec: Omit<SignatureRecord, "txHash">): SignatureRecord {
  // Offline: keep the signed record on the device; it is anchored when the connection returns.
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const full: SignatureRecord = offline ? { ...rec, txHash: "", queued: true } : { ...rec, txHash: anchor(rec) };
  update((s) => ({ signatureRecords: [full, ...s.signatureRecords] }));
  return full;
}

export const signaturesFor = (records: SignatureRecord[], docId: string) => records.filter((r) => r.docId === docId);

/** Anchor every signature queued while offline. Returns how many were synced. */
export function syncQueuedSignatures(): number {
  let n = 0;
  update((s) => ({
    signatureRecords: s.signatureRecords.map((r) => {
      if (!r.queued) return r;
      n++;
      return { ...r, queued: false, txHash: anchor(r) };
    }),
  }));
  return n;
}

const pinDigest = (signerKey: string, pin: string) => sha256Hex(`minenet-pin|${signerKey}|${pin}`);

export async function setSigningPin(signerKey: string, pin: string) {
  const h = await pinDigest(signerKey, pin);
  update((s) => ({ signingPins: { ...s.signingPins, [signerKey]: h } }));
}

export async function checkSigningPin(stored: string | undefined, signerKey: string, pin: string) {
  return !!stored && stored === (await pinDigest(signerKey, pin));
}
