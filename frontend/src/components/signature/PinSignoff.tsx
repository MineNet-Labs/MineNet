"use client";

/**
 * Tier 2 of the signature system: one-click PIN sign-off for daily operational
 * approvals (custody handovers, dispatch, approvals). No drawing, no stamp: the
 * PIN proves who approved, and the record hash proves what was approved.
 *
 * `const rec = await pinSignoff({ ... }); if (rec) doIt();`
 * Works offline: the signed record is queued on the device and anchored when
 * the connection returns.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { IconKey, IconWifiOff } from "@tabler/icons-react";
import { Modal } from "@/components/ui/Modal";
import { getState, useStore } from "@/lib/store";
import { checkSigningPin, deviceLabel, recordSignature, setSigningPin, sha256Hex, syncQueuedSignatures, verificationCode, type SignatureRecord } from "@/lib/signature";

export type PinSigner = { key: string; name: string; title: string; idRef: string; org: string; orgKey: string };

type Ask = {
  title: string;
  /** What is being approved, in plain words. */
  summary: React.ReactNode;
  docType: string;
  docId: string;
  /** Canonical text of the record being approved; its SHA-256 is signed. */
  docText: string;
  signer: PinSigner;
  confirmLabel?: string;
  resolve: (rec: SignatureRecord | null) => void;
};

let current: Ask | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function pinSignoff(opts: Omit<Ask, "resolve">): Promise<SignatureRecord | null> {
  return new Promise((resolve) => {
    current?.resolve(null);
    current = { ...opts, resolve };
    emit();
  });
}

function close(rec: SignatureRecord | null) {
  current?.resolve(rec);
  current = null;
  emit();
}

const MAX_TRIES = 3;
const LOCK_MS = 5 * 60_000;
/** Wrong-PIN lockout, per signer, for this browser session. */
const lockouts = new Map<string, { tries: number; until: number }>();

const subscribeOnline = (fn: () => void) => (window.addEventListener("online", fn), window.addEventListener("offline", fn), () => (window.removeEventListener("online", fn), window.removeEventListener("offline", fn)));
export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

const PIN_INPUT = "h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-center font-mono text-xl tracking-[0.6em] outline-none focus:border-[#1F5B3A] focus:ring-2 focus:ring-[#1F5B3A]/15";

function PinDialog({ ask }: { ask: Ask }) {
  const stored = useStore((s) => s.signingPins[ask.signer.key]);
  const online = useOnline();
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const creating = !stored;

  const submit = async () => {
    setError(null);
    const lock = lockouts.get(ask.signer.key);
    if (lock && lock.until > Date.now()) return setError(`Too many wrong PINs. Try again in ${Math.ceil((lock.until - Date.now()) / 60_000)} min.`);
    if (!/^\d{4,6}$/.test(pin)) return setError("The PIN is 4 to 6 digits.");
    setBusy(true);
    if (creating) {
      if (pin !== confirm) {
        setBusy(false);
        return setError("The two PINs do not match.");
      }
      await setSigningPin(ask.signer.key, pin);
    } else if (!(await checkSigningPin(getState().signingPins[ask.signer.key], ask.signer.key, pin))) {
      const tries = (lock?.tries ?? 0) + 1;
      lockouts.set(ask.signer.key, { tries: tries >= MAX_TRIES ? 0 : tries, until: tries >= MAX_TRIES ? Date.now() + LOCK_MS : 0 });
      setBusy(false);
      setPin("");
      return setError(tries >= MAX_TRIES ? "Wrong PIN three times. Sign-off is locked for 5 minutes." : `Wrong PIN. ${MAX_TRIES - tries} ${MAX_TRIES - tries === 1 ? "try" : "tries"} left.`);
    }
    lockouts.delete(ask.signer.key);
    const hash = await sha256Hex(ask.docText);
    const at = Date.now();
    const rec = recordSignature({
      code: verificationCode(hash, at),
      docType: ask.docType,
      docId: ask.docId,
      docTitle: ask.title,
      docHash: hash,
      docText: ask.docText,
      signer: ask.signer.name,
      title: ask.signer.title,
      idRef: ask.signer.idRef,
      org: ask.signer.org,
      orgKey: ask.signer.orgKey,
      device: deviceLabel(),
      at,
      method: "PIN",
      stamped: false,
    });
    close(rec);
  };

  return (
    <Modal title={ask.title} subtitle={`Sign off as ${ask.signer.name} · ${ask.signer.title}`} onClose={() => close(null)} width={460}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="text-[15px] text-ink/80">{ask.summary}</div>
        {!online && (
          <p className="flex items-start gap-2 rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent-deep">
            <IconWifiOff className="mt-0.5 size-4 shrink-0" /> You are offline. The sign-off is saved on this device and anchored as soon as you reconnect.
          </p>
        )}
        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium"><IconKey className="size-4" /> {creating ? "Choose a sign-off PIN (4–6 digits)" : "Your sign-off PIN"}</span>
          <input autoFocus type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} className={PIN_INPUT} aria-label="Sign-off PIN" />
        </label>
        {creating && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Repeat the PIN</span>
            <input type="password" inputMode="numeric" autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 6))} className={PIN_INPUT} aria-label="Repeat sign-off PIN" />
          </label>
        )}
        {error && <p className="text-sm text-danger">{error}</p>}
        <p className="text-xs text-ink/55">Your PIN, the time and this device are recorded with a SHA-256 hash of what you approve. MineNet never stores the PIN itself.</p>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => close(null)} className="rounded-full border border-gray-200 bg-white px-6 py-3 text-[15px] font-medium hover:bg-page">Cancel</button>
          <button type="submit" disabled={busy || pin.length < 4} className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40">
            {creating ? "Set PIN & sign off" : ask.confirmLabel ?? "Sign off"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Rendered by ConfirmHost, so every portal with confirmations also has PIN sign-off and the offline sync. */
export function PinHost() {
  const ask = useSyncExternalStore(
    (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    () => current,
    () => null,
  );
  useEffect(() => {
    const sync = () => void syncQueuedSignatures();
    if (navigator.onLine) sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, []);
  return ask ? <PinDialog key={ask.docId + ask.title} ask={ask} /> : null;
}
