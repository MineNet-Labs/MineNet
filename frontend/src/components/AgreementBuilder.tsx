"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBuildingBank,
  IconBuildingFactory2,
  IconBuildingStore,
  IconBuildingWarehouse,
  IconCircleCheck,
  IconCircleDashed,
  IconCloudUpload,
  IconDeviceFloppy,
  IconFileText,
  IconLock,
  IconSignature,
  IconTruck,
  IconUmbrella,
  IconX,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { Card, Field, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { StepTitle, Stepper } from "@/components/ui/Steps";
import { SigningModal, useMinerSigning } from "@/components/signature/Signature";
import { COUNTERPARTY_ROLES, ROLE_AGREEMENT, agreementText, counterpartiesFor } from "@/lib/agreements";
import { MINERALS } from "@/lib/data";
import { fmtInputDate } from "@/lib/domain";
import type { AgreementDoc, CounterpartyRole, Offtake } from "@/lib/hqData";
import { type OfftakeDraft, saveAgreement, sendProblems } from "@/lib/proposals";
import { useStore } from "@/lib/store";

const ROLE_ICON: Record<CounterpartyRole, TablerIcon> = {
  Buyer: IconBuildingStore,
  Refinery: IconBuildingFactory2,
  Transporter: IconTruck,
  Warehouse: IconBuildingWarehouse,
  Insurer: IconUmbrella,
  Financier: IconBuildingBank,
};

const STEPS = [
  { label: "Counterparty", hint: "Role and company" },
  { label: "Terms", hint: "What you agree" },
  { label: "Documents", hint: "Annexes to attach" },
  { label: "Review & sign", hint: "Sign and send" },
];

const toInput = (d?: string) => {
  const t = d ? Date.parse(d) : NaN;
  if (Number.isNaN(t)) return "";
  const x = new Date(t);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

async function sha256File(f: File) {
  const buf = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The "Propose a contract" page: pick the counterparty's role and company, set
 * the terms, attach documents, then the Managing Director e-signs (hash,
 * one-time code, signature and company stamp) and it is sent to the
 * counterparty. A live summary on the side shows what is ready. "Save draft"
 * keeps it private at any step.
 */
export function AgreementBuilder({ draft }: { draft?: Offtake }) {
  const router = useRouter();
  const state = useStore((s) => s);
  const authority = useMinerSigning();
  const [step, setStep] = useState(0);
  const [savedId, setSavedId] = useState(draft?.id);
  const [role, setRole] = useState<CounterpartyRole>(draft?.counterpartyRole ?? "Buyer");
  const [party, setParty] = useState(draft?.buyer ?? "");
  const [mineral, setMineral] = useState(draft?.mineral ?? "");
  const [volume, setVolume] = useState(draft?.volumeKg ? String(draft.volumeKg) : "");
  const [price, setPrice] = useState(draft?.priceFormula ?? "");
  const [incoterm, setIncoterm] = useState(draft?.incoterm || "FCA Kigali airport");
  const [payment, setPayment] = useState(draft?.payment || "Letter of credit at sight");
  // Other roles' terms by field key: raw values while editing; the unit is added in the saved agreement.
  const [terms, setTerms] = useState<Record<string, string>>(() => {
    const fields = ROLE_AGREEMENT[draft?.counterpartyRole ?? "Buyer"]?.fields ?? [];
    return Object.fromEntries(
      (draft?.terms ?? []).map((t) => {
        const f = fields.find((x) => x.label === t.label);
        return [f?.key ?? t.label, f?.unit && t.value.endsWith(` ${f.unit}`) ? t.value.slice(0, -(f.unit.length + 1)) : t.value];
      }),
    );
  });
  // New agreements start in a month and run for a year; drafts keep their dates.
  const [from, setFrom] = useState(() => (draft ? toInput(draft.from) : toInput(new Date(Date.now() + 30 * 86_400_000).toDateString())));
  const [to, setTo] = useState(() => (draft ? toInput(draft.to) : toInput(new Date(Date.now() + 395 * 86_400_000).toDateString())));
  const [notes, setNotes] = useState(draft?.notes ?? "");
  const [docs, setDocs] = useState<AgreementDoc[]>(draft?.docs ?? []);
  const [hashing, setHashing] = useState(false);
  const [signing, setSigning] = useState<Offtake | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const cfg = ROLE_AGREEMENT[role];
  const parties = useMemo(() => counterpartiesFor(state, role), [state, role]);
  const chosen = parties.find((p) => p.name === party);
  const RoleIcon = ROLE_ICON[role];

  const value = (): OfftakeDraft => ({
    buyer: party,
    counterpartyRole: role,
    kind: cfg.kind,
    mineral: role === "Buyer" ? mineral : (terms.mineral ?? ""),
    volumeKg: role === "Buyer" ? Number(volume) || 0 : Number(terms.volume) || 0,
    priceFormula: role === "Buyer" ? price : "",
    incoterm: role === "Buyer" ? incoterm : "",
    payment: role === "Buyer" ? payment : (terms.payment ?? ""),
    terms: role === "Buyer" ? undefined : cfg.fields.map((f) => ({ label: f.label, value: terms[f.key]?.trim() ? (f.unit ? `${terms[f.key].trim()} ${f.unit}` : terms[f.key].trim()) : "" })),
    from: fmtInputDate(from),
    to: fmtInputDate(to),
    notes: notes.trim() || undefined,
    docs,
  });
  const v = value();
  const problems = sendProblems(v);
  const termsDone = role === "Buyer" ? !!(mineral && Number(volume) > 0 && price.trim()) : cfg.fields.every((f) => terms[f.key]?.trim());
  const datesDone = !!from && !!to && Date.parse(to) > Date.parse(from);
  const checklist: [string, boolean][] = [
    ["Counterparty chosen", !!party],
    ["Counterparty can receive it", !!party && !chosen?.blocked],
    ["Terms filled in", termsDone],
    ["Dates set", datesDone],
    ["Signed by the Managing Director", false],
  ];

  const saveDraft = () => {
    const res = saveAgreement(v, "draft", savedId);
    if (!res.ok) return toast(res.error ?? "Could not save", "error");
    toast(`Draft ${res.id} saved`);
    router.push("/miner/contracts");
  };

  // Save first (so the agreement has its ID), then the Managing Director signs that exact text.
  const signAndSend = () => {
    if (problems.length) return toast(problems[0], "error");
    const res = saveAgreement(v, "draft", savedId);
    if (!res.ok || !res.id) return toast(res.error ?? "Could not save", "error");
    setSavedId(res.id);
    setSigning({ ...v, id: res.id, status: "Draft", signed: { hq: false, buyer: false } });
  };

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setHashing(true);
    try {
      const added = await Promise.all(Array.from(files).map(async (f) => ({ name: f.name, size: f.size, sha256: await sha256File(f) })));
      setDocs((d) => [...d, ...added.filter((a) => !d.some((x) => x.sha256 === a.sha256))]);
    } finally {
      setHashing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const keyTerms: [string, string][] =
    role === "Buyer"
      ? ([
          ["Mineral", mineral],
          ["Volume", volume ? `${volume} kg / month` : ""],
          ["Price", price],
          ["Delivery", incoterm],
          ["Payment", payment],
        ] as [string, string][])
      : (v.terms ?? []).map((t) => [t.label, t.value] as [string, string]);

  return (
    <>
      <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/miner/contracts" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-[#1F5B3A]">
            <IconArrowLeft className="size-4" /> Contracts & Buyers
          </Link>
          <h1 className="mt-2 text-[26px] leading-tight lg:text-[30px]">{savedId ? `Draft ${savedId}` : "Propose a contract"}</h1>
          <p className="mt-1 text-[15px] text-ink/55">Choose who it&apos;s with, agree the terms, attach the documents, then sign and send it.</p>
        </div>
        <button type="button" onClick={saveDraft} disabled={!party} className="inline-flex items-center gap-2 self-start rounded-full border border-[#1F5B3A]/40 bg-white px-5 py-2.5 text-sm font-semibold text-[#1F5B3A] hover:bg-primary-soft disabled:opacity-40 sm:self-auto">
          <IconDeviceFloppy className="size-4" /> Save draft
        </button>
      </div>

      <Stepper steps={STEPS} step={step} canGo={(i) => i <= step || (i > 0 && !!party)} onStep={setStep} />

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <Card className="p-5 lg:p-7">
          {/* 1 · Counterparty */}
          {step === 0 && (
            <>
              <StepTitle n={1} title="Who is this agreement with?" text="Choose the counterparty's role, then the licensed company. Companies that can't receive agreements right now can still be drafted." />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {COUNTERPARTY_ROLES.map((r) => {
                  const Icon = ROLE_ICON[r];
                  const on = r === role;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => (setRole(r), r !== role && setParty(""))}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${on ? "border-[#1F5B3A] bg-primary-soft" : "border-gray-200 hover:border-gray-300"}`}
                    >
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? "bg-white text-[#1F5B3A]" : "bg-page text-ink/60"}`}><Icon className="size-5" /></span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{r}</span>
                        <span className="block text-xs font-medium text-[#1F5B3A]">{ROLE_AGREEMENT[r].kind}</span>
                        <span className="mt-1 block text-xs text-ink/55">{ROLE_AGREEMENT[r].blurb}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-7 text-label">Choose the {role.toLowerCase()}</p>
              {parties.length === 0 ? (
                <p className="mt-2 rounded-xl bg-page px-4 py-3 text-sm text-ink/60">No licensed {role.toLowerCase()} on MineNet yet.</p>
              ) : (
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {parties.map((p) => {
                    const on = p.name === party;
                    return (
                      <li key={p.name}>
                        <button type="button" onClick={() => setParty(p.name)} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${on ? "border-[#1F5B3A] bg-primary-soft" : "border-gray-200 hover:border-gray-300"}`}>
                          <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${on ? "border-[#1F5B3A] bg-[#1F5B3A]" : "border-gray-300"}`}>{on && <span className="size-1.5 rounded-full bg-white" />}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{p.name}</span>
                            <span className="block truncate text-xs text-ink/55">{p.detail}</span>
                            {p.blocked && <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-danger"><IconLock className="size-3" /> Can be drafted, not sent: {p.blocked}</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {/* 2 · Terms */}
          {step === 1 && (
            <>
              <StepTitle n={2} title={`${cfg.kind} terms`} text={`What ${party || "the counterparty"} and ${authority.org.name} agree. Everything here becomes part of the signed text.`} />
              <div className="grid gap-4 sm:grid-cols-2">
                {role === "Buyer" ? (
                  <>
                    <Field label="Mineral">
                      <Select value={mineral} onChange={(e) => setMineral(e.target.value)}>
                        <option value="" disabled>Select mineral</option>
                        {MINERALS.map((m) => <option key={m}>{m}</option>)}
                      </Select>
                    </Field>
                    <Field label="Volume per month (kg)"><input type="number" min={1} value={volume} onChange={(e) => setVolume(e.target.value)} className={inputClass} placeholder="e.g. 800" /></Field>
                    <Field label="Price formula" className="sm:col-span-2"><input value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} placeholder="e.g. Ta2O5 benchmark × assay % − 9%" /></Field>
                    <Field label="Delivery (Incoterm)">
                      <Select value={incoterm} onChange={(e) => setIncoterm(e.target.value)}>
                        {["FCA Kigali airport", "FCA Kigali dry port", "FOB Dar es Salaam", "FOB Mombasa", "EXW mine site"].map((t) => <option key={t}>{t}</option>)}
                      </Select>
                    </Field>
                    <Field label="Payment">
                      <Select value={payment} onChange={(e) => setPayment(e.target.value)}>
                        {["Letter of credit at sight", "Bank escrow, released on assay", "30% advance · 70% on assay", "Net 30 after delivery"].map((t) => <option key={t}>{t}</option>)}
                      </Select>
                    </Field>
                  </>
                ) : (
                  cfg.fields.map((f) => (
                    <Field key={f.key} label={f.unit ? `${f.label} (${f.unit})` : f.label} className={["lane", "security", "facility", "assay"].includes(f.key) ? "sm:col-span-2" : ""}>
                      {f.type === "select" ? (
                        <Select value={terms[f.key] ?? ""} onChange={(e) => setTerms((t) => ({ ...t, [f.key]: e.target.value }))}>
                          <option value="" disabled>Select</option>
                          {f.options!.map((o) => <option key={o}>{o}</option>)}
                        </Select>
                      ) : (
                        <input type={f.type === "number" ? "number" : "text"} min={0} value={terms[f.key] ?? ""} onChange={(e) => setTerms((t) => ({ ...t, [f.key]: e.target.value }))} placeholder={f.placeholder} className={inputClass} />
                      )}
                    </Field>
                  ))
                )}
                <Field label="Starts"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></Field>
                <Field label="Ends"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} /></Field>
                <Field label="Special terms (optional)" className="sm:col-span-2"><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClass} h-auto py-3`} placeholder="e.g. Penalties, quality bands, termination notice…" /></Field>
              </div>
            </>
          )}

          {/* 3 · Documents */}
          {step === 2 && (
            <>
              <StepTitle n={3} title="Attach documents" text="MineNet writes the agreement text itself. Attach any annexes: board resolution, price annex, specifications, licences. Each file's fingerprint (SHA-256) is signed with the agreement." />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => (e.preventDefault(), void addFiles(e.dataTransfer.files))}
                className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 bg-page/50 px-6 py-10 text-center hover:border-[#1F5B3A]/40"
              >
                <IconCloudUpload className="size-9 text-[#1F5B3A]" />
                <span className="font-medium">{hashing ? "Fingerprinting…" : "Drop files here or browse"}</span>
                <span className="text-xs text-ink/55">PDF, Word or images</span>
              </button>
              <input ref={fileRef} type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden" onChange={(e) => void addFiles(e.target.files)} />
              {docs.length === 0 ? (
                <p className="mt-4 text-sm text-ink/55">No documents yet. Attachments are optional.</p>
              ) : (
                <ul className="mt-4 divide-y divide-gray-100 rounded-2xl border border-gray-100">
                  {docs.map((d) => (
                    <li key={d.sha256} className="flex items-center gap-3 px-4 py-3 text-sm">
                      <IconFileText className="size-5 shrink-0 text-[#1F5B3A]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{d.name}</span>
                        <span className="block truncate font-mono text-[11px] text-ink/50">{kb(d.size)} · sha256 {d.sha256.slice(0, 20)}…</span>
                      </span>
                      <button type="button" onClick={() => setDocs((x) => x.filter((y) => y.sha256 !== d.sha256))} aria-label={`Remove ${d.name}`} className="grid size-8 place-items-center rounded-full text-ink/50 hover:bg-page hover:text-danger"><IconX className="size-4" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {/* 4 · Review & sign */}
          {step === 3 && (
            <>
              <StepTitle n={4} title="Review and sign" text={`This is exactly what ${authority.signer.name} signs and ${party || "the counterparty"} receives. Signing asks for a one-time code, then applies the signature${authority.canStamp ? " and the company stamp" : ""}.`} />
              <pre className="max-h-[460px] overflow-auto rounded-2xl bg-page p-5 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-ink/80">
                {agreementText({ ...v, id: savedId ?? "(new)", status: "Draft", signed: { hq: false, buyer: false } }, authority.org.name)}
              </pre>
              {problems.length > 0 ? (
                <ul className="mt-4 space-y-1.5 rounded-2xl bg-danger-soft/60 p-4 text-sm text-danger">
                  {problems.map((p) => <li key={p} className="flex gap-2"><IconAlertTriangle className="mt-0.5 size-4 shrink-0" /> {p}</li>)}
                </ul>
              ) : (
                <p className="mt-4 flex gap-2 rounded-2xl bg-primary-soft p-4 text-sm text-[#1F5B3A]"><IconCircleCheck className="size-5 shrink-0" /> Ready to sign. It is sent to {party} as soon as it&apos;s signed, and comes into force when they sign too.</p>
              )}
            </>
          )}
        </Card>

        {/* Live summary */}
        <aside className="space-y-4 xl:sticky xl:top-20">
          <Card className="p-5">
            <p className="text-xs font-semibold tracking-wide text-ink/45 uppercase">Summary</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-[#1F5B3A]"><RoleIcon className="size-5" /></span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{party || "No counterparty yet"}</span>
                <span className="block text-xs text-ink/55">{role} · {cfg.kind}</span>
              </span>
            </div>
            <dl className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
              {keyTerms.map(([k, val]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="shrink-0 text-ink/55">{k}</dt>
                  <dd className={`truncate text-right ${val ? "font-medium" : "text-ink/35"}`}>{val || "—"}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-3">
                <dt className="text-ink/55">Term</dt>
                <dd className="text-right font-medium">{from && to ? `${fmtInputDate(from)} – ${fmtInputDate(to)}` : "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-ink/55">Documents</dt>
                <dd className="font-medium">{docs.length}</dd>
              </div>
            </dl>
          </Card>
          <Card className="p-5">
            <p className="text-xs font-semibold tracking-wide text-ink/45 uppercase">Ready to send?</p>
            <ul className="mt-3 space-y-2.5">
              {checklist.map(([label, ok]) => (
                <li key={label} className={`flex items-center gap-2.5 text-sm ${ok ? "text-ink" : "text-ink/50"}`}>
                  {ok ? <IconCircleCheck className="size-5 shrink-0 text-[#1F5B3A]" /> : <IconCircleDashed className="size-5 shrink-0 text-gray-300" />}
                  {label}
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-ink/55">Signed by {authority.signer.name}, {authority.signer.title}{authority.canStamp ? ", with the company stamp" : ""}.</p>
          </Card>
        </aside>
      </div>

      {/* Bottom bar (kept clear of the floating assistant button on the right) */}
      <div className="sticky bottom-3 z-10 sm:pr-16">
        <Card className="flex items-center justify-between gap-3 px-4 py-3 shadow-[0_8px_30px_rgba(17,24,39,0.10)] sm:px-5">
          <button type="button" onClick={() => setStep((n) => Math.max(0, n - 1))} className={`inline-flex items-center gap-2 rounded-full border border-gray-200 px-5 py-2.5 text-[15px] font-medium hover:bg-page ${step === 0 ? "invisible" : ""}`}>
            <IconArrowLeft className="size-4" /> Back
          </button>
          <span className="hidden text-sm text-ink/55 sm:block">Step {step + 1} of {STEPS.length}</span>
          {step < 3 ? (
            <button type="button" onClick={() => setStep((n) => n + 1)} disabled={step === 0 && !party} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-2.5 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40">
              Next <IconArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={signAndSend}
              disabled={!authority.canSign || problems.length > 0}
              title={!authority.canSign ? "Only the Managing Director signs agreements" : problems[0]}
              className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-2.5 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40"
            >
              <IconSignature className="size-5" /> Sign & send
            </button>
          )}
        </Card>
      </div>

      {signing && (
        <SigningModal
          docType={signing.kind ?? cfg.kind}
          docId={signing.id}
          docTitle={`${signing.id} · ${signing.buyer}`}
          docText={agreementText(signing, authority.org.name)}
          signer={authority.signer}
          org={authority.org}
          canStamp={authority.canStamp}
          onClose={() => {
            const sent = state.offtakes.find((o) => o.id === signing.id)?.status !== "Draft";
            setSigning(null);
            // Closed without finishing: it stays a draft and the page stays open.
            if (!sent) toast(`${signing.id} kept as a draft (not signed or sent)`, "info");
            else router.push("/miner/contracts");
          }}
          onSigned={() => {
            const res = saveAgreement(v, "signed", signing.id);
            toast(res.ok ? `${signing.id} signed and sent to ${signing.buyer}` : (res.error ?? "Could not send"), res.ok ? "success" : "error");
          }}
        />
      )}
    </>
  );
}
