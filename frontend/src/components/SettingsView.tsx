"use client";

/**
 * Settings for every portal, ported from AgriHash's RoleSettingsView:
 * identity, registered profile, prices & currency, payout accounts, account
 * recovery (guardians), governance delegation, partners and notification
 * channels. MineNet keeps these in this browser until the backend has user
 * profiles; recovery and delegation are demos until their contracts exist.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  IconAlertCircle,
  IconBell,
  IconBuildingBank,
  IconCheck,
  IconCopy,
  IconDeviceMobile,
  IconExternalLink,
  IconLifebuoy,
  IconLock,
  IconMail,
  IconMessage,
  IconPencil,
  IconPlus,
  IconShieldCheck,
  IconStar,
  IconTrash,
  IconUserPlus,
  IconWorld,
  IconWallet,
  IconX,
} from "@tabler/icons-react";
import { Card, PageHeader, StatusBadge, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { confirmAction } from "@/components/ui/Confirm";
import { addressAvatar } from "@/lib/avatar";
import { useStore } from "@/lib/store";
import { OnChainRoles } from "@/components/explorer/common";
import { saveOrgStamp, saveSignatureMark } from "@/lib/signature";
import { CompanyStamp, SignaturePad, cleanScan, generatedStamp, typedSignature, type Signer, type SigningOrg } from "@/components/signature/Signature";

type Prefs = Record<string, unknown>;
type Save = (patch: Prefs, msg?: string) => void;
const cache = new Map<string, Prefs>();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

/* --------------------------------------------------------------- types */

export type Identity = {
  /** Organisation or person shown on orders, contracts and transfers. */
  name: string;
  /** Participant role from MineNetRegistry (e.g. MINER, INSPECTOR). */
  role: string;
  /** Wallet registered in MineNetRegistry. */
  address: string;
  /** When the account was onboarded on Base Sepolia. */
  registeredOn: string;
  /** Licence or credential line (e.g. "RMB licence ML-2025-081"). */
  credential?: string;
};
export type ProfileField = { key: string; label: string; editable?: boolean; type?: string; wide?: boolean };
export type Partner = { name: string; detail: string; badge?: string };

type PayoutKind = "bank" | "mobile_money";
type PayoutAccount = { id: string; kind: PayoutKind; rail?: string; provider: string; holder: string; masked: string; currency: string; swift?: string; clearing?: string; intermediary?: string; country?: string; label?: string; isDefault: boolean };
type Guardian = { address: string; name: string };
type GuardianChange = { guardians: Guardian[]; threshold: number; effectiveAt: number };
type RecoveryRequest = { newAccount: string; approvals: number; readyAt: number };

/** Local currencies MineNet can price in (CurrencyManager), with demo USD rates from the rate feed. */
const RATES: Record<string, number> = { RWF: 1481, KES: 129.2, UGX: 3688, TZS: 2702, CDF: 2865, USD: 1 };
const DAY_MS = 86_400_000;
/** Guardian changes wait this long, so a stolen wallet cannot swap them at once. */
const GUARDIAN_DELAY_DAYS = 7;
/** A recovery completes this long after enough guardians approve; the owner can cancel meanwhile. */
const RECOVERY_DELAY_DAYS = 3;
const MAX_GUARDIANS = 5;
const USSD_CODE = "*384*1234#";

const isWallet = (v: string) => /^0x[0-9a-fA-F]{40}$/.test(v.trim());
const short = (a: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
const fmtDay = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });

/* ------------------------------------------------------- shared pieces */

const LABEL = "block text-[11px] font-semibold tracking-wider text-ink/55 uppercase";
export const SETTINGS_INPUT =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-[#1F5B3A] focus:ring-2 focus:ring-[#1F5B3A]/15 disabled:bg-page disabled:text-ink/55";
const ERR_INPUT = "border-danger focus:border-danger focus:ring-danger/15";
const PRIMARY = "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#1F5B3A] px-5 text-sm font-medium text-white transition-colors hover:bg-primary disabled:opacity-40";
/** Same, at input height, for a button beside a field. */
const PRIMARY_INLINE = PRIMARY.replace("h-10", "h-11");
const SECONDARY = "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-gray-200 bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-page disabled:opacity-40";
const SECONDARY_INLINE = SECONDARY.replace("h-10", "h-11");
const DANGER = "inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-danger px-5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-40";
const LINK = "inline-flex items-center gap-1 text-sm font-medium hover:underline disabled:opacity-40";

/**
 * Every settings card has the same shell: title (with an optional status
 * beside it), one-line hint, an optional action, a divider, then the content.
 */
export function SettingsCard({ title, hint, action, status, children, className = "" }: { title: string; hint?: React.ReactNode; action?: React.ReactNode; status?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`p-6 ${className}`}>
      <header className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 font-sans text-lg font-semibold">
            {title} {status}
          </h3>
          {hint && <p className="mt-1 text-sm text-ink/60">{hint}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className="pt-5">{children}</div>
    </Card>
  );
}

/** Uppercase label above an input, the same in view and edit mode. */
export function SettingsField({ label, hint, error, className = "", children }: { label: string; hint?: string; error?: string | null; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className={LABEL}>{label}</span>
      {children}
      {error ? <span className="block text-xs text-danger">{error}</span> : hint && <span className="block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${checked ? "bg-[#1F5B3A]" : "bg-gray-200"}`}>
      <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

function Notice({ tone, children }: { tone: "ok" | "danger"; children: React.ReactNode }) {
  const cls = tone === "ok" ? "bg-success-soft text-[#1F6B3A]" : "bg-danger-soft text-danger";
  const Icon = tone === "ok" ? IconCheck : IconAlertCircle;
  return (
    <p role={tone === "danger" ? "alert" : "status"} className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${cls}`}>
      <Icon className="mt-0.5 size-4 shrink-0" /> <span>{children}</span>
    </p>
  );
}

const DemoTag = () => <span className="rounded-full border border-dashed border-gray-300 px-2 py-0.5 text-[11px] font-medium tracking-wide text-ink/55 uppercase">Demo</span>;

/** Field check shown under the input while typing; null when the value is fine. */
function problem(key: string, type: string | undefined, v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return "Enter a valid email address, e.g. name@company.rw";
  if (/phone/i.test(key) && t.replace(/\D/g, "").length < 9) return "Enter the full number, e.g. +250 788 123 456";
  return null;
}

/** Warns before the tab is closed or reloaded while a form has unsaved changes. */
function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

/** Current time, read in handlers and state initialisers only. */
const now = () => Date.now();

/* ---------------------------------------------------------------- view */

export function SettingsView({
  storageKey,
  defaults,
  subtitle,
  select,
  toggles,
  identity,
  profileFields,
  profileHint = "Kept in MineNet's database; only its hash is anchored in the registry. Partners see this name on orders, contracts and transfers.",
  onProfileSave,
  currency = false,
  payouts = false,
  partners,
  extra,
  signing,
}: {
  storageKey: string;
  defaults: Prefs;
  subtitle: string;
  select?: { key: string; label: string; options: string[] };
  toggles: [string, string][];
  identity?: Identity;
  profileFields?: ProfileField[];
  profileHint?: string;
  /** Lets a portal also write the edited profile to the shared store. */
  onProfileSave?: (v: Record<string, string>) => void;
  currency?: boolean;
  /** true, or the payout rails and default bank country for this role. */
  payouts?: boolean | PayoutSetup;
  partners?: { title: string; subtitle: string; items: Partner[]; empty: string };
  extra?: React.ReactNode;
  /** Visual signature and company stamp setup, for roles that sign documents. */
  signing?: SigningSetup;
}) {
  const read = () => {
    if (!cache.has(storageKey)) {
      try {
        cache.set(storageKey, { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") });
      } catch {
        cache.set(storageKey, defaults);
      }
    }
    return cache.get(storageKey)!;
  };
  // React needs a stable server snapshot; the first defaults are enough before hydration.
  const [initial] = useState(defaults);
  const p = useSyncExternalStore(subscribe, read, () => initial);
  const save: Save = (patch, msg) => {
    const next = { ...read(), ...patch };
    cache.set(storageKey, next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* storage blocked: keep in memory */
    }
    listeners.forEach((l) => l());
    if (msg) toast(msg);
  };

  const fields: ProfileField[] = profileFields ?? [
    { key: "name", label: "Full name", editable: true },
    { key: "email", label: "Email", editable: true, type: "email" },
    { key: "phone", label: "Phone", editable: true },
  ];
  const wallet = identity?.address ?? "";
  // Names the RRA accepts on a Rwandan payout account: the RDB-registered name and the contact's National ID name.
  const holders = [...new Set([identity?.name ?? "", ...fields.filter((f) => /^(name|orgName|business|contact)$/.test(f.key)).map((f) => String(p[f.key] ?? ""))].map((v) => v.trim()).filter(Boolean))];

  return (
    <>
      <PageHeader title="Settings" subtitle={subtitle} />
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          {identity && <IdentityCard identity={identity} />}
          <ProfileCard fields={fields} values={p} hint={profileHint} onSave={(v) => (save(v, "Profile updated"), onProfileSave?.(v))} />
          {signing && <SignatureCard setup={signing} />}
          {currency && <CurrencyCard value={String(p.currency ?? "Automatic")} onChange={(v) => save({ currency: v }, "Local currency updated")} />}
          {payouts && <PayoutsCard wallet={wallet} accounts={(p.payoutAccounts as PayoutAccount[] | undefined) ?? []} onChange={(payoutAccounts) => save({ payoutAccounts })} holders={holders} setup={payouts === true ? { rails: [] } : payouts} />}
          {extra}
          <RecoveryCard wallet={wallet} p={p} save={save} />
          <DelegationCard wallet={wallet} p={p} save={save} />
          {toggles.length > 0 && <AlertsCard p={p} save={save} toggles={toggles} />}
        </div>
        <div className="min-w-0 space-y-5 lg:col-span-4">
          {partners && <PartnersCard {...partners} />}
          <NotificationsCard p={p} save={save} />
          <PreferencesCard p={p} save={save} select={select} />
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------- identity */

function IdentityCard({ identity: given }: { identity: Identity }) {
  const [copied, setCopied] = useState(false);
  const wallet = useStore((s) => s.walletAddress);
  const identity = { ...given, name: given.name || "Your account", address: wallet || given.address };
  return (
    <Card className="flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
      {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI */}
      <img src={addressAvatar(identity.address || identity.name)} alt="" className="size-16 shrink-0 rounded-full ring-1 ring-gray-200" />
      <div className="min-w-0 space-y-1.5">
        <p className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          <span className="font-sans text-xl font-semibold">{identity.name}</span>
          <span className="rounded-full border border-gray-200 bg-page px-2.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase">{identity.role}</span>
        </p>
        {identity.address ? (
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-start">
            <span className="font-mono text-sm break-all text-ink/70">{identity.address}</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(identity.address);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              aria-label="Copy address"
              className="text-ink/45 hover:text-ink"
            >
              {copied ? <IconCheck className="size-4 text-[#1F5B3A]" /> : <IconCopy className="size-4" />}
            </button>
            <a href={`https://sepolia.basescan.org/address/${identity.address}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-[#1F5B3A] hover:underline">
              BaseScan <IconExternalLink className="size-3.5" />
            </a>
          </p>
        ) : (
          <p className="text-sm text-ink/60">Not registered on-chain.</p>
        )}
        {wallet && <OnChainRoles address={wallet} />}
        {(identity.registeredOn || identity.credential) && (
          <p className={LABEL}>
            {identity.registeredOn && <>Registered on Base Sepolia: {identity.registeredOn}</>}
            {identity.registeredOn && identity.credential && " · "}
            {identity.credential}
          </p>
        )}
      </div>
    </Card>
  );
}

/* --------------------------------------------------------------- profile */

/** View mode shows every field; Edit turns the same card into a form, fields in place (no popup). */
function ProfileCard({ fields, values, hint, onSave }: { fields: ProfileField[]; values: Prefs; hint: string; onSave: (v: Record<string, string>) => void }) {
  const editable = fields.filter((f) => f.editable);
  const locked = fields.filter((f) => !f.editable);
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [saved, setSaved] = useState(false);
  const start = () => (setSaved(false), setForm(Object.fromEntries(editable.map((f) => [f.key, String(values[f.key] ?? "")]))));
  const dirty = !!form && editable.some((f) => form[f.key] !== String(values[f.key] ?? ""));
  const errors: Record<string, string | null> = form ? Object.fromEntries(editable.map((f) => [f.key, problem(f.key, f.type, form[f.key])])) : {};
  const invalid = Object.values(errors).some(Boolean);
  useUnsavedGuard(dirty);

  return (
    <SettingsCard
      title="Registered profile"
      hint={hint}
      action={
        !form &&
        editable.length > 0 && (
          <button onClick={start} className={SECONDARY}>
            <IconPencil className="size-4" /> Edit
          </button>
        )
      }
    >
      {!form ? (
        <>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
                <dt className={LABEL}>{f.label}</dt>
                <dd className="mt-1 text-[15px] font-medium break-words">{String(values[f.key] ?? "") || "—"}</dd>
              </div>
            ))}
          </dl>
          {saved && <p className="mt-4 text-sm font-medium text-[#1F5B3A]">Profile updated.</p>}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (invalid) return;
            onSave(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])));
            setForm(null);
            setSaved(true);
          }}
          onKeyDown={(e) => e.key === "Escape" && setForm(null)}
          noValidate
          className="space-y-5"
        >
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {fields.map((f) =>
              f.editable ? (
                <SettingsField key={f.key} label={f.label} error={errors[f.key]} className={f.wide ? "sm:col-span-2" : ""}>
                  <input
                    autoFocus={f.key === editable[0]?.key}
                    type={f.type ?? "text"}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    maxLength={120}
                    aria-invalid={!!errors[f.key]}
                    className={`${SETTINGS_INPUT} ${errors[f.key] ? ERR_INPUT : ""}`}
                  />
                </SettingsField>
              ) : (
                <SettingsField key={f.key} label={f.label} className={f.wide ? "sm:col-span-2" : ""}>
                  <span className="relative block">
                    <input disabled value={String(values[f.key] ?? "") || "—"} className={`${SETTINGS_INPUT} pr-10`} />
                    <IconLock className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink/35" />
                  </span>
                </SettingsField>
              ),
            )}
          </div>
          <p className="text-sm text-ink/60">
            {locked.length > 0 ? "Locked fields come from your licence validation and can only be changed by the issuing authority. " : ""}
            Saving updates your profile everywhere partners see it. Press Esc to cancel.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={!dirty || invalid} className={PRIMARY}>
              Save profile
            </button>
            <button type="button" onClick={() => setForm(null)} className={SECONDARY}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </SettingsCard>
  );
}

/* ---------------------------------------------------- signature & stamp */

export type SigningSetup = { signer: Signer; org: SigningOrg; canStamp: boolean };

/**
 * One-time setup of the signer's visual signature and the organisation's
 * official stamp, so they are not re-uploaded for every document. Only
 * holders of stamp authority (owner / super admin) can change the stamp.
 */
function SignatureCard({ setup }: { setup: SigningSetup }) {
  const { signer, org, canStamp } = setup;
  const mark = useStore((s) => s.signatureMarks[signer.key]);
  const stored = useStore((s) => s.orgStamps[org.key]);
  const stamp = stored ?? generatedStamp(org, signer.name);
  const [editing, setEditing] = useState<"Drawn" | "Typed" | "Uploaded" | null>(null);
  const [draft, setDraft] = useState<string | null>(null);

  const start = (m: "Drawn" | "Typed" | "Uploaded") => {
    setEditing(m);
    setDraft(m === "Typed" ? typedSignature(signer.name) : null);
  };

  return (
    <SettingsCard title="Signature & company stamp" hint="Saved once, applied when you sign contracts and official documents. Each use asks for a one-time code first.">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <p className={LABEL}>Your signature · {signer.name}</p>
          {editing ? (
            <>
              {editing === "Drawn" && <SignaturePad onChange={setDraft} height={160} />}
              {editing === "Typed" && (
                <div className="grid h-40 place-items-center rounded-2xl border border-gray-200 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
                  {draft && <img src={draft} alt="Typed signature preview" className="max-h-20 max-w-[90%] object-contain" />}
                </div>
              )}
              {editing === "Uploaded" && (
                <label className="grid h-40 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-gray-300 bg-white text-center hover:bg-page">
                  {draft ? (
                    // eslint-disable-next-line @next/next/no-img-element -- cleaned scan data URL
                    <img src={draft} alt="Uploaded signature preview" className="max-h-28 max-w-[85%] object-contain" />
                  ) : (
                    <span className="px-4 text-sm text-ink/60">Photo or scan of your signature on white paper; the paper is removed automatically.</span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setDraft(await cleanScan(f));
                    }}
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  disabled={!draft}
                  onClick={() => {
                    saveSignatureMark(signer.key, { method: editing, image: draft!, legalName: signer.name, savedAt: new Date().toLocaleDateString("en-GB") });
                    setEditing(null);
                    toast("Signature saved");
                  }}
                  className={PRIMARY}
                >
                  Save signature
                </button>
                <button onClick={() => setEditing(null)} className={SECONDARY}>
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid h-40 place-items-center rounded-2xl border border-gray-200 bg-white">
                {mark ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signature data URL
                  <img src={mark.image} alt={`Signature of ${signer.name}`} className="max-h-28 max-w-[85%] object-contain" />
                ) : (
                  <span className="text-sm text-ink/50">No signature saved yet</span>
                )}
              </div>
              {mark && <p className="text-xs text-ink/55">{mark.method} · saved {mark.savedAt}</p>}
              <div className="flex flex-wrap gap-2">
                <button onClick={() => start("Drawn")} className={SECONDARY}>Draw</button>
                <button onClick={() => start("Typed")} className={SECONDARY}>Type</button>
                <button onClick={() => start("Uploaded")} className={SECONDARY}>Upload scan</button>
                {mark && (
                  <button onClick={() => (saveSignatureMark(signer.key, null), toast("Signature removed", "info"))} className={`${LINK} ml-1 text-danger`}>
                    Remove
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        <section className="space-y-3">
          <p className={LABEL}>Official stamp · {org.name}</p>
          <div className="grid h-40 place-items-center rounded-2xl border border-gray-200 bg-white">
            <CompanyStamp setup={stamp} date="DD MMM YYYY" code="MN-XXXX-XXXX-XXXX" size={140} />
          </div>
          <p className="text-xs text-ink/55">
            {stamp.kind === "Uploaded" ? `Uploaded scan · ${stamp.updatedBy}, ${stamp.updatedAt}` : `Generated from your RDB name, ${org.tin}, ${org.district} and role.`} The signing date and verification code are printed in every impression.
          </p>
          {canStamp ? (
            <div className="flex flex-wrap gap-2">
              <label className={`${SECONDARY} cursor-pointer`}>
                Upload stamp scan
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    saveOrgStamp(org.key, { ...generatedStamp(org, signer.name), kind: "Uploaded", image: await cleanScan(f, 600), updatedAt: new Date().toLocaleDateString("en-GB") });
                    toast("Company stamp uploaded");
                  }}
                />
              </label>
              {stamp.kind === "Uploaded" && (
                <button onClick={() => (saveOrgStamp(org.key, { ...generatedStamp(org, signer.name), updatedAt: new Date().toLocaleDateString("en-GB") }), toast("Using the generated stamp", "info"))} className={SECONDARY}>
                  Use generated stamp
                </button>
              )}
            </div>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-page px-3 py-2 text-sm text-ink/60">
              <IconLock className="size-4 shrink-0" /> Only the company owner (super admin) can change the stamp.
            </p>
          )}
        </section>
      </div>
    </SettingsCard>
  );
}

/* -------------------------------------------------------------- currency */

function CurrencyCard({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const code = value === "Automatic" ? "RWF" : value;
  return (
    <SettingsCard title="Prices and currency" hint="Every price on MineNet is shown in US dollars, so buyers and sellers in any country see the same number. Your own currency is shown beside it.">
      <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
        <SettingsField label="Local currency">
          <Select value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="Automatic">Automatic (from my profile country)</option>
            {Object.keys(RATES).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </SettingsField>
        <div className="rounded-xl bg-page px-4 py-2.5 text-sm">
          <p className="font-medium tabular-nums">{code === "USD" ? "Showing dollars only" : `1 USD = ${code} ${RATES[code].toLocaleString("en-US")}`}</p>
          <p className="text-ink/55">1 USDC = $1.00 · oracle feed, demo values</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-ink/60">You can type prices in your currency: they are converted to dollars at the live rate (CurrencyManager) before they are listed, and settled in USDC.</p>
    </SettingsCard>
  );
}

/* -------------------------------------------------------------- payouts */

/*
 * Payout rules by country (MineNet payment policy):
 * - Rwanda (miners, cooperatives, transporters, workers): bank account or mobile money, RWF or USD,
 *   Rwandan bank list, number typed twice, SWIFT optional. The holder must match the RDB-registered
 *   name or the National ID name (RRA tax and royalty compliance).
 * - Anywhere else (international buyers, smelters, refiners): international wire (SWIFT) only, USD,
 *   EUR or GBP; bank name, IBAN or account number, SWIFT mandatory, routing number (US) or sort code
 *   (UK), optional intermediary bank.
 * - No cards: bulk 3TG and gold trades are restricted on card networks, cost 2.9–3.9%+ and can be
 *   charged back for up to 120 days, while bank wires are final.
 */

type Country = { code: string; name: string; iban?: number; local?: true; clearing?: "routing" | "sortcode" };
const COUNTRIES: Country[] = [
  { code: "RW", name: "Rwanda", local: true },
  { code: "BE", name: "Belgium", iban: 16 },
  { code: "CN", name: "China" },
  { code: "CD", name: "DR Congo" },
  { code: "FR", name: "France", iban: 27 },
  { code: "DE", name: "Germany", iban: 22 },
  { code: "HK", name: "Hong Kong" },
  { code: "IN", name: "India" },
  { code: "JP", name: "Japan" },
  { code: "KE", name: "Kenya" },
  { code: "MY", name: "Malaysia" },
  { code: "NL", name: "Netherlands", iban: 18 },
  { code: "SG", name: "Singapore" },
  { code: "CH", name: "Switzerland", iban: 21 },
  { code: "TZ", name: "Tanzania" },
  { code: "TH", name: "Thailand" },
  { code: "UG", name: "Uganda" },
  { code: "AE", name: "United Arab Emirates", iban: 23 },
  { code: "GB", name: "United Kingdom", iban: 22, clearing: "sortcode" },
  { code: "US", name: "United States", clearing: "routing" },
];
const countryOf = (code: string) => COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
const countryName = (code: string) => COUNTRIES.find((c) => c.code === code)?.name ?? code;
const RW_BANKS = ["Bank of Kigali", "I&M Bank Rwanda", "BPR Bank Rwanda", "Equity Bank Rwanda", "Access Bank Rwanda", "Ecobank Rwanda", "NCBA Bank Rwanda", "GT Bank Rwanda", "Bank of Africa Rwanda", "Zigama CSS"];
const RW_WALLETS = ["MTN MoMo", "Airtel Money"];
const CURRENCIES = { local: ["RWF", "USD"], intl: ["USD", "EUR", "GBP"] };

/** ISO country code as a small badge (flag emoji do not render on Windows). */
const CountryBadge = ({ code }: { code: string }) => <span className="rounded-md bg-page px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-ink/70 ring-1 ring-gray-200">{code}</span>;

/** Rwandan numbering plan: 078/079 MTN, 072/073 Airtel. */
function detectWallet(national: string): string | null {
  const p = national.slice(0, 2);
  return p === "78" || p === "79" ? "MTN MoMo" : p === "72" || p === "73" ? "Airtel Money" : null;
}

const cleanAccount = (v: string) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 34);
const groupAccount = (raw: string) => raw.replace(/(.{4})(?=.)/g, "$1 ");
/** Rwandan mobile number without the leading 0 or 250. */
function cleanPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("250")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 9);
}
const groupPhone = (d: string) => d.replace(/^(\d{3})(\d{0,3})(\d{0,3})$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" "));
const cleanSwift = (v: string) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 11);
const groupSortCode = (d: string) => d.replace(/^(\d{2})(\d{0,2})(\d{0,2})$/, (_, a, b, c) => [a, b, c].filter(Boolean).join("-"));
const SWIFT_RE = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;

/** IBAN check digits (ISO 13616, mod 97). */
function ibanOk(iban: string) {
  const r = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const ch of r) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1;
}
/** ABA routing number checksum (3-7-1 weights). */
function abaOk(n: string) {
  if (!/^\d{9}$/.test(n)) return false;
  const d = n.split("").map(Number);
  return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])) % 10 === 0;
}
function swiftProblem(v: string, country: Country, required: boolean): string | null {
  if (!v) return required ? "Enter the SWIFT / BIC code; international wires cannot be sent without it." : null;
  if (!SWIFT_RE.test(v)) return "A SWIFT / BIC code has 8 or 11 characters, e.g. BKIGRWRW.";
  if (v.slice(4, 6) !== country.code) return `This SWIFT code is for a bank in ${countryName(v.slice(4, 6))}, not ${country.name}.`;
  return null;
}

/** Names compared the way the RRA does: case, punctuation and "Limited"/"Ltd" don't matter. */
const normName = (v: string) => v.toLowerCase().replace(/\blimited\b/g, "ltd").replace(/[^a-z0-9]+/g, " ").trim();

const EMPTY_PAYOUT = { kind: "bank" as PayoutKind, holder: "", bank: "", wallet: "", number: "", confirm: "", swift: "", clearing: "", interBank: "", interSwift: "", country: "RW", currency: "RWF", label: "" };
type PayoutForm = typeof EMPTY_PAYOUT;
type PayoutField = keyof PayoutForm;

function payoutErrors(f: PayoutForm, holders: string[], withIntermediary: boolean): Partial<Record<PayoutField, string>> {
  const c = countryOf(f.country);
  const e: Partial<Record<PayoutField, string>> = {};
  const holder = f.holder.trim();
  if (!holder) e.holder = "Enter the name on the account.";
  else if (holder.length < 3) e.holder = "Enter the full name on the account.";
  else if (c.local && holders.length && !holders.some((h) => normName(h) === normName(holder))) e.holder = "For RRA tax and royalty compliance, the holder must match your RDB-registered name or your National ID name.";

  if (f.kind === "mobile_money") {
    if (!f.number) e.number = "Enter your mobile money number.";
    else if (f.number.length < 9) e.number = "Your mobile money number is incomplete.";
    else if (!/^7[2389]/.test(f.number)) e.number = "Enter an MTN (078/079) or Airtel (072/073) number.";
    if (!f.wallet) e.wallet = "Choose your mobile money provider.";
  } else {
    if (!f.bank.trim()) e.bank = c.local ? "Choose your bank." : "Enter the bank name.";
    if (!f.number) e.number = c.iban ? "Enter the IBAN." : "Enter the account number.";
    else if (c.iban) {
      if (!f.number.startsWith(c.code)) e.number = `A ${c.name} IBAN starts with ${c.code}.`;
      else if (f.number.length !== c.iban) e.number = `A ${c.name} IBAN has ${c.iban} characters; this one has ${f.number.length}.`;
      else if (!ibanOk(f.number)) e.number = "This IBAN is not valid; check for a mistyped character.";
    } else if (f.number.length < 6) e.number = "The account number is incomplete.";
    const sw = swiftProblem(f.swift, c, !c.local);
    if (sw) e.swift = sw;
    if (c.clearing === "routing" && !abaOk(f.clearing)) e.clearing = f.clearing ? "This routing number is not valid (9 digits, ABA checksum)." : "Enter the 9-digit ABA routing number.";
    if (c.clearing === "sortcode" && !/^\d{6}$/.test(f.clearing)) e.clearing = "Enter the 6-digit sort code, e.g. 20-00-00.";
    if (withIntermediary) {
      if (!f.interBank.trim()) e.interBank = "Enter the intermediary bank's name, or remove it.";
      if (!SWIFT_RE.test(f.interSwift)) e.interSwift = "Enter the intermediary bank's SWIFT / BIC (8 or 11 characters).";
    }
  }
  if (f.number && !e.number && f.confirm !== f.number) e.confirm = "The numbers don't match.";
  return e;
}

/** A field group: one bordered box, rows separated by hairlines, one focus ring for the box. */
function FieldGroup({ label, hint, error, children }: { label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-ink/80">{label}</p>
      <div className={`divide-y overflow-hidden rounded-xl border bg-white shadow-[0_1px_2px_rgba(17,24,39,0.05)] transition-shadow focus-within:ring-4 ${error ? "divide-danger/30 border-danger focus-within:ring-danger/10" : "divide-gray-200 border-gray-300 focus-within:border-[#1F5B3A] focus-within:ring-[#1F5B3A]/10"}`}>
        {children}
      </div>
      {error ? (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-danger">
          <IconAlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      ) : (
        hint && <div className="text-xs text-ink/55">{hint}</div>
      )}
    </div>
  );
}

const CELL = "h-12 w-full min-w-0 bg-transparent px-3.5 text-[15px] text-ink outline-none placeholder:text-ink/40";

function GroupSelect({ value, onChange, onBlur, options, placeholder, label, before }: { value: string; onChange: (v: string) => void; onBlur?: () => void; options: (string | { value: string; label: string })[]; placeholder?: string; label: string; before?: React.ReactNode }) {
  return (
    <div className="relative flex items-center">
      {before && <span className="pointer-events-none absolute left-3.5 flex items-center">{before}</span>}
      <div className="w-full">
        {/* Choosing a value counts as leaving the field, so validation runs as before. */}
        <Select size="bare" aria-label={label} value={value} onChange={(e) => (onChange(e.target.value), onBlur?.())} className={before ? "pl-12" : ""}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => {
            const opt = typeof o === "string" ? { value: o, label: o } : o;
            return (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            );
          })}
        </Select>
      </div>
    </div>
  );
}

const Initials = ({ name }: { name: string }) => (
  <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-[#1F5B3A]">
    {name ? name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() : <IconBuildingBank className="size-4" />}
  </span>
);

function PayoutForm({ holders, defaultCountry, onSave, onCancel }: { holders: string[]; defaultCountry: string; onSave: (a: Omit<PayoutAccount, "id" | "isDefault">) => void; onCancel: () => void }) {
  const start = countryOf(defaultCountry);
  const [f, setF] = useState<PayoutForm>({ ...EMPTY_PAYOUT, country: start.code, currency: start.local ? "RWF" : "USD" });
  const [touched, setTouched] = useState<Partial<Record<PayoutField, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [intermediary, setIntermediary] = useState(false);
  const c = countryOf(f.country);
  const local = !!c.local;
  const mobile = local && f.kind === "mobile_money";
  const errors = payoutErrors(f, holders, !local && intermediary);
  const show = (k: PayoutField) => ((tried || touched[k]) && errors[k]) || undefined;
  const blur = (k: PayoutField) => () => setTouched((t) => ({ ...t, [k]: true }));
  const set = (patch: Partial<PayoutForm>) => setF((x) => ({ ...x, ...patch }));
  useUnsavedGuard(!!(f.holder || f.number));

  const reset = () => {
    setTouched({});
    setTried(false);
  };
  const setKind = (kind: PayoutKind) => {
    set({ kind, number: "", confirm: "", wallet: "", bank: "", swift: "" });
    reset();
  };
  const setCountry = (code: string) => {
    const nc = countryOf(code);
    // Only Rwandan accounts can use mobile money; elsewhere it is an international wire.
    set({ country: code, currency: nc.local ? "RWF" : "USD", kind: nc.local ? f.kind : "bank", bank: "", wallet: "", number: "", confirm: "", swift: "", clearing: "" });
    setIntermediary(false);
    reset();
  };
  const setNumber = (v: string) => {
    if (!mobile) return set({ number: cleanAccount(v) });
    const n = cleanPhone(v);
    set({ number: n, wallet: detectWallet(n) ?? f.wallet });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) return;
    onSave({
      kind: mobile ? "mobile_money" : "bank",
      rail: mobile ? "Mobile money" : local ? "Local transfer (RTGS)" : "International wire (SWIFT)",
      provider: mobile ? f.wallet : f.bank.trim(),
      holder: f.holder.trim(),
      masked: c.iban ? `${f.number.slice(0, 4)} •••• ${f.number.slice(-4)}` : `•••• ${f.number.slice(-4)}`,
      currency: f.currency,
      swift: mobile ? undefined : f.swift || undefined,
      clearing: c.clearing && f.clearing ? `${c.clearing === "routing" ? "Routing" : "Sort code"} •••${f.clearing.slice(-3)}` : undefined,
      intermediary: !local && intermediary ? `${f.interBank.trim()} (${f.interSwift})` : undefined,
      country: c.name,
      label: f.label.trim() || undefined,
    });
  };

  const methods = local
    ? ([
        ["bank", "Bank account", "Local transfer · RWF or USD", IconBuildingBank],
        ["mobile_money", "Mobile money", RW_WALLETS.join(" · "), IconDeviceMobile],
      ] as const)
    : ([["bank", "International wire", "SWIFT · USD, EUR or GBP", IconWorld]] as const);
  const detected = mobile ? detectWallet(f.number) : null;
  const numberLabel = c.iban ? "IBAN" : "Account number";

  return (
    <form onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel()} noValidate className="space-y-5 rounded-2xl border border-gray-200 bg-page/40 p-5 sm:p-6">
      <FieldGroup label="Bank country" hint={local ? "Rwandan accounts can receive by bank transfer or mobile money." : "Accounts outside Rwanda are paid by international wire (SWIFT) only."}>
        <GroupSelect label="Bank country" value={f.country} onChange={setCountry} options={COUNTRIES.map((x) => ({ value: x.code, label: x.name }))} before={<CountryBadge code={c.code} />} />
      </FieldGroup>

      <div className={`grid gap-3 ${methods.length > 1 ? "sm:grid-cols-2" : ""}`} role="radiogroup" aria-label="Payout method">
        {methods.map(([id, label, sub, Icon]) => {
          const on = (mobile ? "mobile_money" : "bank") === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setKind(id)} className={`flex items-start gap-3 rounded-xl border bg-white p-4 text-left transition-all ${on ? "border-[#1F5B3A] ring-4 ring-[#1F5B3A]/10" : "border-gray-300 hover:border-gray-400"}`}>
              <Icon className={`mt-0.5 size-5 shrink-0 ${on ? "text-[#1F5B3A]" : "text-ink/50"}`} />
              <span className="min-w-0">
                <span className={`block text-[15px] font-semibold ${on ? "text-[#1F5B3A]" : ""}`}>{label}</span>
                <span className="block truncate text-xs text-ink/55">{sub}</span>
              </span>
            </button>
          );
        })}
      </div>

      <FieldGroup
        label="Account holder name"
        error={show("holder")}
        hint={
          local && holders.length > 0 ? (
            <span className="flex flex-wrap items-center gap-1.5">
              Must match your RDB-registered name or National ID (RRA rule):
              {holders.map((h) => (
                <button key={h} type="button" onClick={() => set({ holder: h })} className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-xs font-medium text-ink/75 hover:border-[#1F5B3A] hover:text-[#1F5B3A]">
                  {h}
                </button>
              ))}
            </span>
          ) : undefined
        }
      >
        <input value={f.holder} onChange={(e) => set({ holder: e.target.value })} onBlur={blur("holder")} autoComplete="name" placeholder={local ? "As registered with RDB or on your National ID" : "Full legal name, as the bank knows it"} aria-invalid={!!show("holder")} className={CELL} />
      </FieldGroup>

      {mobile ? (
        <FieldGroup label="Mobile money" error={show("number") || show("wallet")}>
          <div className="flex items-center">
            <span className="flex h-12 shrink-0 items-center gap-1.5 border-r border-gray-200 bg-page/60 px-3.5 text-[15px] text-ink/70">
              <CountryBadge code="RW" /> +250
            </span>
            <input value={groupPhone(f.number)} onChange={(e) => setNumber(e.target.value)} onBlur={blur("number")} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="788 123 456" aria-label="Mobile money number" aria-invalid={!!show("number")} className={`${CELL} tabular-nums`} />
            {detected && <span className="mr-3 shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-[#1F5B3A]">{detected}</span>}
          </div>
          <GroupSelect label="Provider" value={f.wallet} onChange={(v) => set({ wallet: v })} onBlur={blur("wallet")} options={RW_WALLETS} placeholder="Select your provider" before={<IconDeviceMobile className="size-5 text-ink/45" />} />
        </FieldGroup>
      ) : (
        <FieldGroup label="Bank details" error={show("bank") || show("number") || show("swift") || show("clearing")}>
          {local ? (
            <GroupSelect label="Bank" value={f.bank} onChange={(v) => set({ bank: v })} onBlur={blur("bank")} options={RW_BANKS} placeholder="Select your bank" before={<Initials name={f.bank} />} />
          ) : (
            <input value={f.bank} onChange={(e) => set({ bank: e.target.value })} onBlur={blur("bank")} placeholder="Bank name, e.g. Deutsche Bank AG" aria-label="Bank name" autoComplete="off" className={CELL} />
          )}
          <div className="relative flex items-center">
            <input value={groupAccount(f.number)} onChange={(e) => setNumber(e.target.value)} onBlur={blur("number")} autoComplete="off" spellCheck={false} placeholder={c.iban ? `${c.code}00 0000 0000 …` : "Account number"} aria-label={numberLabel} aria-invalid={!!show("number")} className={`${CELL} pr-10 tracking-wide tabular-nums`} />
            <IconLock className="pointer-events-none absolute right-3.5 size-4 text-ink/35" />
          </div>
          <div className={`grid divide-x divide-gray-200 ${c.clearing ? "grid-cols-2" : "grid-cols-1"}`}>
            <input value={f.swift} onChange={(e) => set({ swift: cleanSwift(e.target.value) })} onBlur={blur("swift")} placeholder={local ? "SWIFT / BIC (optional)" : "SWIFT / BIC"} aria-label="SWIFT or BIC" spellCheck={false} className={`${CELL} uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal`} />
            {c.clearing === "routing" && <input value={f.clearing} onChange={(e) => set({ clearing: e.target.value.replace(/\D/g, "").slice(0, 9) })} onBlur={blur("clearing")} inputMode="numeric" placeholder="Routing number (ABA)" aria-label="ABA routing number" className={`${CELL} tabular-nums`} />}
            {c.clearing === "sortcode" && <input value={groupSortCode(f.clearing)} onChange={(e) => set({ clearing: e.target.value.replace(/\D/g, "").slice(0, 6) })} onBlur={blur("clearing")} inputMode="numeric" placeholder="Sort code" aria-label="Sort code" className={`${CELL} tabular-nums`} />}
          </div>
        </FieldGroup>
      )}

      <FieldGroup label={mobile ? "Confirm mobile money number" : `Confirm ${c.iban ? "IBAN" : "account number"}`} error={show("confirm")}>
        {mobile ? (
          <div className="flex items-center">
            <span className="flex h-12 shrink-0 items-center border-r border-gray-200 bg-page/60 px-3.5 text-[15px] text-ink/70">+250</span>
            <input value={groupPhone(f.confirm)} onChange={(e) => set({ confirm: cleanPhone(e.target.value) })} onBlur={blur("confirm")} type="tel" inputMode="tel" autoComplete="off" placeholder="Type it again" aria-label="Confirm number" className={`${CELL} tabular-nums`} />
          </div>
        ) : (
          <input value={groupAccount(f.confirm)} onChange={(e) => set({ confirm: cleanAccount(e.target.value) })} onBlur={blur("confirm")} onPaste={(e) => e.preventDefault()} autoComplete="off" spellCheck={false} placeholder="Type it again (pasting is off)" aria-label={c.iban ? "Confirm IBAN" : "Confirm account number"} className={`${CELL} tracking-wide tabular-nums`} />
        )}
      </FieldGroup>

      {!local &&
        (intermediary ? (
          <FieldGroup label="Intermediary bank" error={show("interBank") || show("interSwift")} hint="Only if your bank routes USD or EUR wires through a correspondent bank.">
            <div className="grid grid-cols-[1.4fr_1fr] divide-x divide-gray-200">
              <input value={f.interBank} onChange={(e) => set({ interBank: e.target.value })} onBlur={blur("interBank")} placeholder="Bank name" aria-label="Intermediary bank name" className={CELL} />
              <input value={f.interSwift} onChange={(e) => set({ interSwift: cleanSwift(e.target.value) })} onBlur={blur("interSwift")} placeholder="SWIFT / BIC" aria-label="Intermediary SWIFT or BIC" spellCheck={false} className={`${CELL} uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal`} />
            </div>
            <button
              type="button"
              onClick={() => {
                setIntermediary(false);
                set({ interBank: "", interSwift: "" });
              }}
              className="w-full px-3.5 py-2.5 text-left text-sm text-ink/60 hover:bg-page/60"
            >
              Remove intermediary bank
            </button>
          </FieldGroup>
        ) : (
          <button type="button" onClick={() => setIntermediary(true)} className={`${LINK} text-[#1F5B3A]`}>
            <IconPlus className="size-4" /> Add an intermediary bank (optional)
          </button>
        ))}

      <FieldGroup label="Currency and nickname">
        <div className="grid grid-cols-[1fr_1.6fr] divide-x divide-gray-200">
          <GroupSelect label="Payout currency" value={f.currency} onChange={(v) => set({ currency: v })} options={local ? CURRENCIES.local : CURRENCIES.intl} />
          <input value={f.label} onChange={(e) => set({ label: e.target.value })} maxLength={40} placeholder="Nickname (optional)" aria-label="Nickname" className={CELL} />
        </div>
      </FieldGroup>

      <div className="space-y-3 pt-1">
        <button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1F5B3A] text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(31,91,58,0.25)] transition-colors hover:bg-primary">
          <IconLock className="size-4" /> Save payout account
        </button>
        <button type="button" onClick={onCancel} className="h-11 w-full rounded-full text-sm font-medium text-ink/65 hover:bg-white">
          Cancel
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink/55">
          <IconShieldCheck className="size-4 shrink-0 text-[#1F5B3A]" /> Encrypted before storage. Only the last four digits are ever shown again.
        </p>
      </div>
    </form>
  );
}

/* Payment rails by transaction type, shown to the roles they concern. */
export type PayoutRail = "lots" | "hauling" | "insurance" | "wages";
const RAILS: Record<PayoutRail, { title: string; method: string; currency: string; when: string }> = {
  lots: { title: "Bulk mineral lots", method: "Bank wire (local RTGS or international SWIFT), or bank escrow / letter of credit", currency: "USD · RWF", when: "Released on the QR delivery handover and the final assay certificate, with RRA and RMB royalties deducted." },
  hauling: { title: "Hauling invoices", method: "Bank transfer or corporate mobile money", currency: "RWF", when: "Raised automatically when a trip reaches Delivered · Custody released." },
  insurance: { title: "Premiums and claims", method: "Corporate bank transfer", currency: "RWF · USD", when: "Tied to the insured worker headcount and to verified incident claims." },
  wages: { title: "Worker wages and salaries", method: "Mobile money (MTN MoMo, Airtel) or a personal bank account", currency: "RWF", when: "Calculated from verified QR shift scans; unpaid excused leave and blocked day-off scans are excluded." },
};

export type PayoutSetup = { rails: PayoutRail[]; country?: string };

/**
 * Where the money goes (AgriHash's PayoutAccountsSection, with MineNet's
 * country rules). Escrow always settles on-chain to the connected wallet;
 * bank and mobile money accounts keep only their last four digits.
 */
function PayoutsCard({ wallet, accounts, onChange, holders, setup }: { wallet: string; accounts: PayoutAccount[]; onChange: (a: PayoutAccount[]) => void; holders: string[]; setup: PayoutSetup }) {
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <SettingsCard
      title="Payout accounts"
      hint="Where your payments go. Rwandan accounts receive by local bank transfer or mobile money; accounts abroad by international wire. Cards are not used for mineral payments."
      action={
        !adding && (
          <button
            onClick={() => {
              setAdding(true);
              setNotice(null);
            }}
            className={PRIMARY}
          >
            <IconPlus className="size-4" /> Add account
          </button>
        )
      }
    >
      <div className="space-y-4">
        {notice && <Notice tone="ok">{notice}</Notice>}

        {adding && (
          <PayoutForm
            holders={holders}
            defaultCountry={setup.country ?? "RW"}
            onCancel={() => setAdding(false)}
            onSave={(a) => {
              onChange([...accounts, { ...a, id: `PA-${now()}`, isDefault: accounts.length === 0 }]);
              setAdding(false);
              setNotice("Payout account saved. The payment partner verifies it before the first payout.");
            }}
          />
        )}

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#1F5B3A]/25 bg-primary-soft/40 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#1F5B3A] ring-1 ring-gray-100">
            <IconWallet className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 font-medium">
              Connected wallet <StatusBadge tone="success" dot={false}>Receives escrow</StatusBadge>
            </span>
            <span className="block truncate font-mono text-sm text-ink/60">{wallet ? short(wallet) : "Not connected"} · Base · nothing waiting to withdraw</span>
          </span>
        </div>

        {accounts.length > 0 && (
          <ul className="space-y-3">
            {accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 p-4 transition-colors hover:bg-page/60">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-[#1F5B3A]">{a.kind === "mobile_money" ? <IconDeviceMobile className="size-5" /> : a.country && a.country !== "Rwanda" ? <IconWorld className="size-5" /> : <IconBuildingBank className="size-5" />}</span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-medium">
                      {a.provider} {a.isDefault && <StatusBadge tone="success" dot={false}>Default</StatusBadge>}
                    </span>
                    <span className="block truncate text-sm text-ink/60">
                      {a.holder} · <span className="font-mono">{a.masked}</span> · {a.currency}
                      {a.country ? ` · ${a.country}` : ""}
                      {a.label ? ` · ${a.label}` : ""}
                    </span>
                    {(a.rail || a.swift || a.clearing || a.intermediary) && <span className="block truncate text-xs text-ink/50">{[a.rail, a.swift && `SWIFT ${a.swift}`, a.clearing, a.intermediary && `via ${a.intermediary}`].filter(Boolean).join(" · ")}</span>}
                  </span>
                </span>
                <span className="flex items-center gap-4">
                  {!a.isDefault && (
                    <button
                      onClick={() => {
                        onChange(accounts.map((x) => ({ ...x, isDefault: x.id === a.id })));
                        setNotice(`${a.provider} is now your default payout account.`);
                      }}
                      className={`${LINK} text-[#1F5B3A]`}
                    >
                      <IconStar className="size-4" /> Make default
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      if (!(await confirmAction({ title: "Remove payout account?", message: `${a.provider} ${a.masked} will be removed.`, confirmLabel: "Remove", tone: "danger" }))) return;
                      const rest = accounts.filter((x) => x.id !== a.id);
                      onChange(a.isDefault && rest.length ? rest.map((x, i) => ({ ...x, isDefault: i === 0 })) : rest);
                      setNotice(`${a.provider} removed.`);
                    }}
                    aria-label={`Remove ${a.provider} account`}
                    className={`${LINK} text-danger`}
                  >
                    <IconTrash className="size-4" /> Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}

        {setup.rails.length > 0 && (
          <div className="rounded-2xl border border-gray-200">
            <p className="border-b border-gray-100 px-4 py-3 text-sm font-semibold">How you are paid on MineNet</p>
            <ul className="divide-y divide-gray-100">
              {setup.rails.map((k) => {
                const r = RAILS[k];
                return (
                  <li key={k} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[180px_1fr] sm:gap-4">
                    <span className="font-medium">{r.title}</span>
                    <span className="min-w-0">
                      <span className="block">
                        {r.method} <span className="ml-1 rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink/65">{r.currency}</span>
                      </span>
                      <span className="mt-0.5 block text-ink/55">{r.when}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </SettingsCard>
  );
}

/* --------------------------------------------------------------- recovery */

/**
 * Account recovery (AgriHash's RecoverySettings; a demo here): name guardians
 * and how many must agree. If the wallet is lost they move the account,
 * role, licences and lots to a new wallet; the owner has three days to
 * cancel. Changing existing guardians waits seven days.
 */
function RecoveryCard({ wallet, p, save }: { wallet: string; p: Prefs; save: Save }) {
  const guardians = (p.guardians as Guardian[] | undefined) ?? [];
  const threshold = Number(p.guardianThreshold ?? 0);
  const change = p.guardianChange as GuardianChange | undefined;
  const request = p.recoveryRequest as RecoveryRequest | undefined;
  const [draft, setDraft] = useState<{ list: Guardian[]; threshold: number; address: string; name: string } | null>(null);
  const [nowMs] = useState(now);
  useUnsavedGuard(!!draft && (draft.list.length !== guardians.length || !!draft.address));

  const addr = draft?.address.trim() ?? "";
  const addrOk = isWallet(addr);
  const addrError = !draft || !addr
    ? null
    : !addrOk
      ? "Enter a full wallet address (0x followed by 40 characters)."
      : addr.toLowerCase() === wallet.toLowerCase()
        ? "You cannot be your own guardian."
        : draft.list.some((g) => g.address.toLowerCase() === addr.toLowerCase())
          ? "Already a guardian."
          : null;

  const commit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || draft.list.length === 0) return;
    const t = Math.min(draft.threshold, draft.list.length);
    if (guardians.length === 0) save({ guardians: draft.list, guardianThreshold: t }, "Guardians saved");
    else save({ guardianChange: { guardians: draft.list, threshold: t, effectiveAt: now() + GUARDIAN_DELAY_DAYS * DAY_MS } }, `Guardian change queued for ${GUARDIAN_DELAY_DAYS} days`);
    setDraft(null);
  };

  return (
    <SettingsCard
      title="Account recovery"
      status={
        <>
          {guardians.length > 0 ? <StatusBadge tone="success">Protected</StatusBadge> : <StatusBadge tone="pending">Not set up</StatusBadge>}
          <DemoTag />
        </>
      }
      hint="If you lose your phone or wallet, people you trust can move your account, role, licences and lots to a new wallet. Choose people who would know it is really you."
      action={
        !draft && (
          <button onClick={() => setDraft({ list: [...guardians], threshold: Math.max(1, threshold || 1), address: "", name: "" })} className={guardians.length ? SECONDARY : PRIMARY}>
            <IconLifebuoy className="size-4" /> {guardians.length ? "Change guardians" : "Choose guardians"}
          </button>
        )
      }
    >
      <div className="space-y-4">
        {request && (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm">
            <p className="font-medium text-danger">
              A recovery of this account to <span className="font-mono">{short(request.newAccount)}</span> is underway ({request.approvals} of {threshold} guardians). It can be completed from {fmtDay(request.readyAt)}.
            </p>
            <p className="text-danger">If this was not you, cancel it now.</p>
            <button onClick={() => save({ recoveryRequest: undefined }, "Recovery cancelled")} className={DANGER}>
              Cancel this recovery
            </button>
          </div>
        )}

        {!draft && guardians.length === 0 && <p className="text-sm text-ink/60">No guardians yet. Family, your cooperative or a trusted officer are good choices.</p>}

        {!draft && guardians.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">
              Any {threshold} of these {guardians.length} can recover your account:
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {guardians.map((g) => (
                <li key={g.address} className="flex items-center gap-3 rounded-xl bg-page px-3 py-2.5 text-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI */}
                  <img src={addressAvatar(g.address)} alt="" className="size-8 shrink-0 rounded-full" />
                  <span className="min-w-0">
                    <b className="block truncate font-medium">{g.name || "Guardian"}</b>
                    <span className="block truncate font-mono text-xs text-ink/55">{short(g.address)}</span>
                  </span>
                  <IconShieldCheck className="ml-auto size-4 shrink-0 text-[#1F5B3A]" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {change && (
          <div className="space-y-3 rounded-2xl border border-accent/30 bg-accent-soft p-4 text-sm">
            <p className="text-accent-deep">
              A change to {change.guardians.length} guardian{change.guardians.length === 1 ? "" : "s"} (any {change.threshold}) takes effect {fmtDay(change.effectiveAt)}. The wait protects you if someone else gets hold of your wallet.
            </p>
            <div className="flex flex-wrap gap-3">
              {nowMs >= change.effectiveAt ? (
                <button onClick={() => save({ guardians: change.guardians, guardianThreshold: change.threshold, guardianChange: undefined }, "Guardians updated")} className={PRIMARY}>
                  Apply change
                </button>
              ) : (
                <button onClick={() => save({ guardians: change.guardians, guardianThreshold: change.threshold, guardianChange: undefined }, "Demo: skipped the 7-day wait; guardians updated")} className={`${SECONDARY} border-dashed text-ink/70`}>
                  Demo: skip the wait and apply
                </button>
              )}
              <button onClick={() => save({ guardianChange: undefined }, "Change dropped")} className={SECONDARY}>
                Drop change
              </button>
            </div>
          </div>
        )}

        {draft && (
          <form onSubmit={commit} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} noValidate className="space-y-5 rounded-2xl border border-gray-200 bg-page/50 p-5">
            {draft.list.length > 0 && (
              <ul className="space-y-2">
                {draft.list.map((g) => (
                  <li key={g.address} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI */}
                    <img src={addressAvatar(g.address)} alt="" className="size-7 shrink-0 rounded-full" />
                    <span className="min-w-0 flex-1 truncate">
                      <b className="font-medium">{g.name || "Guardian"}</b> <span className="font-mono text-xs text-ink/55">{short(g.address)}</span>
                    </span>
                    <button type="button" aria-label={`Remove ${g.name || g.address}`} onClick={() => setDraft({ ...draft, list: draft.list.filter((x) => x !== g) })} className="grid size-8 place-items-center rounded-full text-ink/45 hover:bg-danger-soft hover:text-danger">
                      <IconX className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {draft.list.length < MAX_GUARDIANS && (
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-start">
                <SettingsField label="Name">
                  <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Marie (sister)" className={SETTINGS_INPUT} />
                </SettingsField>
                <SettingsField label="Guardian's wallet" error={addrError}>
                  <input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} placeholder="0x…" className={`${SETTINGS_INPUT} font-mono ${addrError ? ERR_INPUT : ""}`} />
                </SettingsField>
                <button type="button" disabled={!addrOk || !!addrError} onClick={() => setDraft({ ...draft, list: [...draft.list, { address: addr, name: draft.name.trim() }], address: "", name: "" })} className={`${SECONDARY_INLINE} sm:mt-[22px]`}>
                  <IconUserPlus className="size-4" /> Add
                </button>
              </div>
            )}
            {draft.list.length > 0 && (
              <SettingsField label="Guardians needed to agree" className="max-w-xs">
                <Select value={String(Math.min(draft.threshold, draft.list.length))} onChange={(e) => setDraft({ ...draft, threshold: Number(e.target.value) })}>
                  {draft.list.map((_, i) => (
                    <option key={i} value={String(i + 1)}>
                      {`${i + 1} of ${draft.list.length}`}
                    </option>
                  ))}
                </Select>
              </SettingsField>
            )}
            {guardians.length > 0 && <p className="text-sm text-ink/60">Changing existing guardians takes {GUARDIAN_DELAY_DAYS} days to apply.</p>}
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={draft.list.length === 0} className={PRIMARY}>
                Save guardians
              </button>
              <button type="button" onClick={() => setDraft(null)} className={SECONDARY}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {!draft && guardians.length > 0 && !request && (
          <button onClick={() => save({ recoveryRequest: { newAccount: `0x${"9f3c".repeat(10)}`, approvals: 1, readyAt: now() + RECOVERY_DELAY_DAYS * DAY_MS } }, "Demo: a guardian started a recovery")} className="text-sm text-ink/55 underline decoration-dashed underline-offset-4 hover:text-ink">
            Demo: a guardian starts a recovery
          </button>
        )}
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------- delegation */

/** Let another registered wallet vote on protocol proposals with your voting power (demo). */
function DelegationCard({ wallet, p, save }: { wallet: string; p: Prefs; save: Save }) {
  const current = typeof p.delegate === "string" ? p.delegate : "";
  const [to, setTo] = useState("");
  const [done, setDone] = useState(false);
  const ok = isWallet(to);
  const self = ok && to.trim().toLowerCase() === wallet.toLowerCase();
  const error = to && !ok ? "Enter a full wallet address (0x followed by 40 characters)." : null;

  return (
    <SettingsCard title="Delegate governance votes" status={<DemoTag />} hint="Let another registered wallet vote on protocol proposals with your voting power. You can take it back at any time.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          save({ delegate: self ? "" : to.trim() }, self ? "Voting power back with you" : "Voting power delegated");
          setTo("");
          setDone(true);
        }}
      >
        <SettingsField label="Delegate wallet" error={error}>
          <span className="flex flex-col gap-2 sm:flex-row">
            <input
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setDone(false);
              }}
              placeholder="0x… delegate wallet"
              className={`${SETTINGS_INPUT} font-mono ${error ? ERR_INPUT : ""}`}
            />
            <button type="submit" disabled={!ok} className={PRIMARY_INLINE}>
              Delegate
            </button>
          </span>
        </SettingsField>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-page px-4 py-3 text-sm">
        <span>
          {current ? (
            <>
              Currently delegated to <b className="font-mono font-medium">{short(current)}</b>
            </>
          ) : (
            "You vote with your own voting power."
          )}
        </span>
        {current && (
          <button
            onClick={() => {
              save({ delegate: "" }, "Voting power back with you");
              setDone(false);
            }}
            className={`${LINK} text-[#1F5B3A]`}
          >
            Take it back
          </button>
        )}
      </div>
      {done && <p className="mt-3 text-sm font-medium text-[#1F5B3A]">Delegation recorded.</p>}
    </SettingsCard>
  );
}

/* -------------------------------------------------------------- partners */

const PARTNERS_SHOWN = 5;

function PartnersCard({ title, subtitle, items, empty }: { title: string; subtitle: string; items: Partner[]; empty: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, PARTNERS_SHOWN);
  return (
    <SettingsCard title={title} hint={subtitle}>
      {items.length === 0 ? (
        <p className="text-sm text-ink/60">{empty}</p>
      ) : (
        <ul className="space-y-2.5">
          {shown.map((it) => (
            <li key={it.name + it.detail} className="flex items-center gap-3 rounded-xl bg-page px-3 py-2.5 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URI */}
              <img src={addressAvatar(it.name)} alt="" className="size-9 shrink-0 rounded-full" />
              <span className="min-w-0 flex-1">
                <b className="block truncate font-medium">{it.name}</b>
                <span className="block truncate text-ink/60">{it.detail}</span>
              </span>
              {it.badge && <StatusBadge tone="neutral" dot={false}>{it.badge}</StatusBadge>}
            </li>
          ))}
        </ul>
      )}
      {items.length > PARTNERS_SHOWN && (
        <button onClick={() => setAll(!all)} className={`${LINK} mt-3 text-[#1F5B3A]`}>
          {all ? "Show fewer" : `Show all ${items.length}`}
        </button>
      )}
    </SettingsCard>
  );
}

/* ---------------------------------------------------------- notifications */

/** How MineNet reaches this account (AgriHash's NotificationChannels): push, SMS (+ USSD), email. */
function NotificationsCard({ p, save }: { p: Prefs; save: Save }) {
  const [saved, setSaved] = useState(false);
  const quiet: Save = (patch) => {
    save(patch);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  return (
    <SettingsCard title="Notifications" hint="Choose how MineNet reaches you." status={saved ? <span className="text-xs font-medium text-[#1F5B3A]">Saved</span> : null}>
      <div className="divide-y divide-gray-100">
        <PushRow on={p.push === true} save={quiet} />
        <SmsRow p={p} save={quiet} />
        <div className="space-y-2 pt-4">
          <p className="flex items-center gap-2 text-[15px] font-medium">
            <IconMail className="size-4" /> Email
          </p>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 text-ink/60">Email alerts{p.email ? ` (${String(p.email)})` : ""}</span>
            <Switch checked={p.emailAlerts !== false} onChange={(v) => quiet({ emailAlerts: v })} label="Email alerts" />
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}

const noopSubscribe = () => () => {};

function PushRow({ on, save }: { on: boolean; save: Save }) {
  const [note, setNote] = useState<string | null>(null);
  // Read after hydration: the server cannot know, so it assumes support (no hydration mismatch).
  const supported = useSyncExternalStore(noopSubscribe, () => "Notification" in window, () => true);
  const enable = async () => {
    setNote(null);
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setNote("Notifications are blocked for this site. Allow them in the browser settings, then try again.");
    save({ push: true });
  };
  return (
    <div className="space-y-2 pb-4">
      <p className="flex items-center gap-2 text-[15px] font-medium">
        <IconBell className="size-4" /> Push notifications on this device
      </p>
      <p className="text-sm text-ink/60">Alerts appear even when MineNet is closed.</p>
      {!supported ? (
        <p className="text-sm text-accent-deep">This browser cannot receive push notifications.</p>
      ) : on ? (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => save({ push: false })} className={SECONDARY}>
            Turn off
          </button>
          <button
            onClick={() => {
              if (Notification.permission !== "granted") return setNote("Notifications are blocked for this site.");
              new Notification("MineNet", { body: "Test notification: alerts will look like this." });
            }}
            className={SECONDARY}
          >
            Send a test
          </button>
        </div>
      ) : (
        <button onClick={enable} className={PRIMARY}>
          Turn on
        </button>
      )}
      {note && <p className="text-sm text-accent-deep">{note}</p>}
    </div>
  );
}

function SmsRow({ p, save }: { p: Prefs; save: Save }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<{ to: string; code: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const linked = typeof p.smsPhone === "string" && p.smsPhone ? p.smsPhone : "";

  return (
    <div className="space-y-2 py-4">
      <p className="flex items-center gap-2 text-[15px] font-medium">
        <IconMessage className="size-4" /> Text messages (SMS)
      </p>
      <p className="text-sm text-ink/60">For phones without internet. Your number also lets you use the USSD menu and SMS commands.</p>
      {linked ? (
        <div className="space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <IconDeviceMobile className="size-4" /> Linked to {linked}
            </span>
            <button onClick={() => save({ smsPhone: "", smsAlerts: false })} className={SECONDARY}>
              Remove number
            </button>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink/60">Send alerts by SMS</span>
            <Switch checked={p.smsAlerts !== false} onChange={(v) => save({ smsAlerts: v })} label="Send alerts by SMS" />
          </div>
          <p className="text-xs text-ink/55">On a basic phone, dial {USSD_CODE} or text HELP to the MineNet number.</p>
        </div>
      ) : sent ? (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (code !== sent.code) return setError("That code is not right.");
            save({ smsPhone: sent.to, smsAlerts: true });
            setSent(null);
            setCode("");
            setError(null);
          }}
        >
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="Enter the 6-digit code we texted" aria-label="Verification code" className={SETTINGS_INPUT} />
          <button type="submit" disabled={code.length !== 6} className={PRIMARY_INLINE}>
            Confirm
          </button>
        </form>
      ) : (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            const c = String(100000 + Math.floor(Math.random() * 900000));
            setSent({ to: phone.trim(), code: c });
            setError(null);
            toast(`Demo: no SMS service yet, your code is ${c}`, "info");
          }}
        >
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="0788 123 456" aria-label="Phone number" className={SETTINGS_INPUT} />
          <button type="submit" disabled={phone.replace(/\D/g, "").length < 9} className={PRIMARY_INLINE}>
            Send code
          </button>
        </form>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------- alert topics */

/** What to be alerted about: a two-column grid of switches. */
function AlertsCard({ p, save, toggles }: { p: Prefs; save: Save; toggles: [string, string][] }) {
  const on = toggles.filter(([k]) => Boolean(p[k])).length;
  const all = on === toggles.length;
  return (
    <SettingsCard
      title="Alert topics"
      hint={`${on} of ${toggles.length} on. Alerts go to every channel you turned on.`}
      action={
        <button onClick={() => save(Object.fromEntries(toggles.map(([k]) => [k, !all])), all ? "All alerts off" : "All alerts on")} className={SECONDARY}>
          {all ? "Turn all off" : "Turn all on"}
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {toggles.map(([k, label]) => {
          const checked = Boolean(p[k]);
          return (
            <div key={k} className={`flex min-h-[56px] items-center justify-between gap-4 rounded-xl border px-4 py-3 transition-colors ${checked ? "border-[#1F5B3A]/25 bg-primary-soft/40" : "border-gray-200"}`}>
              <span className="text-[15px]">{label}</span>
              <Switch checked={checked} onChange={(v) => save({ [k]: v })} label={label} />
            </div>
          );
        })}
      </div>
    </SettingsCard>
  );
}

/* ------------------------------------------------------------- preferences */

function PreferencesCard({ p, save, select }: { p: Prefs; save: Save; select?: { key: string; label: string; options: string[] } }) {
  return (
    <SettingsCard title="Preferences" hint="Saved on this device.">
      <div className="space-y-4">
        {select && (
          <SettingsField label={select.label}>
            <Select value={String(p[select.key] ?? select.options[0])} onChange={(e) => save({ [select.key]: e.target.value }, "Preference saved")}>
              {select.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </Select>
          </SettingsField>
        )}
        <SettingsField label="Language" hint="Translations arrive once the copy is final; your choice is saved now.">
          <Select value={String(p.language ?? "English")} onChange={(e) => save({ language: e.target.value }, "Language saved")}>
            <option>English</option>
            <option>Kinyarwanda</option>
            <option>Français</option>
          </Select>
        </SettingsField>
      </div>
    </SettingsCard>
  );
}
