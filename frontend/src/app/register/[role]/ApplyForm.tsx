"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft, IconArrowRight, IconBuilding, IconCheck, IconFileCheck, IconId, IconSend, IconShieldCheck, IconUpload, IconUser, IconWallet, IconX } from "@tabler/icons-react";
import { inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { PublicShell } from "@/components/landing/PublicShell";
import { ConnectWalletModal } from "@/components/wallet/ConnectWallet";
import { update, useStore } from "@/lib/store";
import { submitRoleApplication } from "@/lib/api";
import { PORTAL, requestRole, short, type RegistrationDetails } from "@/lib/wallet";
import { roleBySlug } from "../roles";

const MAX_MB = 10;
const COUNTRIES = ["Rwanda", "Democratic Republic of the Congo", "Uganda", "Kenya", "Tanzania", "Burundi", "United Arab Emirates", "China", "Malaysia", "Thailand", "Belgium", "United Kingdom", "United States", "Other"];
const ORG_TYPES = ["Company (Ltd)", "Cooperative", "Public institution", "Sole proprietor"];

type Form = RegistrationDetails & { legalName: string; email: string };
type Errors = Partial<Record<keyof Form | "docs" | "terms", string>>;

const EMPTY: Form = { legalName: "", orgType: ORG_TYPES[0], regNo: "", country: "Rwanda", city: "", address: "", contactName: "", contactTitle: "", email: "", phone: "", licenceNo: "", licenceExpiry: "" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9 ]{7,15}$/;

/** A labelled input with its error under it. */
function Input({ label, error, hint, required = true, className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  return (
    <label className={`block space-y-2 ${className}`}>
      <span className="text-label">
        {label} {required && <span className="text-danger">*</span>}
      </span>
      <input {...props} aria-invalid={!!error} className={`${inputClass} ${error ? "border-danger focus:border-danger" : ""} ${props.readOnly ? "bg-page" : ""}`} />
      {error ? <span className="block text-xs text-danger">{error}</span> : hint && <span className="block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}

function Row({ k, v }: { k: string; v?: string }) {
  return <div className="flex justify-between gap-4 py-2 text-sm"><span className="text-ink/60">{k}</span><span className="text-right font-medium">{v || "—"}</span></div>;
}

function DocUpload({ label, file, error, onPick }: { label: string; file?: File; error?: boolean; onPick: (f?: File) => void }) {
  const [drag, setDrag] = useState(false);
  const take = (f?: File) => {
    if (f && f.size > MAX_MB * 1024 * 1024) return toast(`${f.name} is over ${MAX_MB} MB`, "error");
    onPick(f);
  };
  return (
    <div>
      <p className="mb-2 text-label">{label} <span className="text-danger">*</span></p>
      {file ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#1F5B3A]/30 bg-primary-soft/40 px-4 py-3">
          <IconFileCheck className="size-6 shrink-0 text-[#1F5B3A]" />
          <span className="min-w-0 flex-1"><b className="block truncate text-sm font-medium">{file.name}</b><span className="text-xs text-ink/60">{(file.size / 1024 / 1024).toFixed(2)} MB</span></span>
          <button type="button" onClick={() => onPick(undefined)} aria-label={`Remove ${file.name}`} className="grid size-8 place-items-center rounded-full hover:bg-white"><IconX className="size-4" /></button>
        </div>
      ) : (
        <label
          onDragOver={(e) => (e.preventDefault(), setDrag(true))}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => (e.preventDefault(), setDrag(false), take(e.dataTransfer.files[0]))}
          className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-4 text-sm transition ${drag ? "border-[#1F5B3A] bg-primary-soft/40" : error ? "border-danger/60" : "border-gray-200 hover:border-[#1F5B3A]/50"}`}
        >
          <IconUpload className="size-5 text-[#1F5B3A]" />
          <span className="flex-1"><b className="font-medium text-[#1F5B3A]">Upload</b> or drag the file here<span className="block text-xs text-ink/55">PDF, JPG or PNG, up to {MAX_MB} MB</span></span>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => take(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}

/**
 * Applying for a role, one step at a time: organisation, contact person, licence (licensed roles),
 * documents, then a review with the declaration. Each step is checked before the next one opens.
 */
export function ApplyForm({ slug }: { slug: string }) {
  const def = roleBySlug(slug)!;
  const licensed = !!def.authority;
  const router = useRouter();
  const wallet = useStore((s) => s.walletAddress);
  const [f, setF] = useState<Form>(EMPTY);
  const [files, setFiles] = useState<Record<string, File | undefined>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [agreed, setAgreed] = useState(false);
  const [step, setStep] = useState(0);
  const [connect, setConnect] = useState(false);

  const steps = [
    { key: "org", label: "Organisation", icon: IconBuilding },
    { key: "contact", label: "Contact person", icon: IconUser },
    ...(licensed ? [{ key: "licence", label: "Licence & documents", icon: IconId }] : []),
    { key: "review", label: "Review & submit", icon: IconShieldCheck },
  ];
  const current = steps[step].key;
  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  // Runs on clicks only (never while the page is prerendered).
  const check = (key: string): Errors => {
    const e: Errors = {};
    const today = new Date().toISOString().slice(0, 10);
    if (key === "org") {
      if (f.legalName.trim().length < 2) e.legalName = "Enter the registered name.";
      if (f.country === "Rwanda" ? !/^\d{9}$/.test(f.regNo.trim()) : f.regNo.trim().length < 3) e.regNo = f.country === "Rwanda" ? "A Rwandan TIN has 9 digits." : "Enter the company registration number.";
      if (!f.city.trim()) e.city = "Enter the district or city.";
      if (f.address.trim().length < 5) e.address = "Enter the street address or plot number.";
    }
    if (key === "contact") {
      if (f.contactName.trim().split(/\s+/).length < 2) e.contactName = "Enter the first and last name.";
      if (!f.contactTitle.trim()) e.contactTitle = "Enter their position.";
      if (!EMAIL.test(f.email.trim())) e.email = "Enter a valid email address.";
      if (!PHONE.test(f.phone.trim())) e.phone = "Enter a phone number with country code, e.g. +250 788 123 456.";
    }
    if (key === "licence") {
      if ((f.licenceNo ?? "").trim().length < 3) e.licenceNo = `Enter the ${def.licence?.toLowerCase()} number.`;
      if (!f.licenceExpiry || f.licenceExpiry <= today) e.licenceExpiry = "The licence must still be valid.";
      if (def.docs.some((d) => !files[d])) e.docs = "Upload every document.";
    }
    if (key === "review" && !agreed) e.terms = "Confirm the declaration to submit.";
    return e;
  };

  const next = () => {
    const e = check(current);
    setErrors(e);
    if (Object.keys(e).length) return toast("Fix the highlighted fields", "error");
    setStep((n) => n + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = () => {
    if (!wallet) return setConnect(true);
    for (const s of steps) {
      const e = check(s.key);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(steps.indexOf(s));
        return toast("Some details are missing", "error");
      }
    }
    const { legalName, email, ...details } = f;
    requestRole({
      role: def.role,
      org: legalName.trim(),
      email: email.trim(),
      docs: def.docs,
      files: def.docs.map((d) => ({ doc: d, name: files[d]!.name, size: files[d]!.size })),
      details: { ...details, licenceNo: licensed ? details.licenceNo : undefined, licenceExpiry: licensed ? details.licenceExpiry : undefined },
    });
    // Licensed roles go to the licensing authority's queue on the API.
    if (licensed)
      void submitRoleApplication({
        walletAddress: wallet.toLowerCase(),
        role: def.role,
        orgName: legalName.trim(),
        email: email.trim(),
        docs: def.docs.map((d) => `${d}: ${files[d]!.name}`),
        details: { ...details, authority: def.authority },
      }).catch(() => toast(`Saved here, but it could not reach ${def.authority}. Try again in a moment.`, "error"));
    if (def.role === "Buyer") update(() => ({ tradeWorkspace: "buyer" }));
    if (licensed) {
      toast(`Application sent to ${def.authority}`);
      router.push("/register");
    } else {
      toast(`Welcome, you're in as ${def.role}`);
      router.push(PORTAL[def.role]);
    }
  };

  return (
    <PublicShell footer={false} nav={false}>
      <div className="mx-auto max-w-[1080px] px-5 py-10">
        <Link href="/register" className="mb-6 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium shadow-sm hover:bg-page">
          <IconArrowLeft className="size-5" /> All roles
        </Link>
        <h1 className="text-[32px] font-bold">{licensed ? `Apply for the ${def.role} role` : `Register as ${def.role}`}</h1>
        <p className="mt-2 max-w-[680px] text-ink/70">{licensed ? `${def.authority} reviews your application (${def.time}). We'll email you once it's approved.` : def.text}</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Steps */}
          <ol className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
            {steps.map((s, i) => {
              const done = i < step;
              const Icon = s.icon;
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    disabled={i > step}
                    onClick={() => setStep(i)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm whitespace-nowrap ${i === step ? "bg-white font-semibold shadow-[0_4px_24px_rgba(17,24,39,0.06)]" : "text-ink/60 enabled:hover:bg-white/60"}`}
                  >
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? "bg-[#1F5B3A] text-white" : i === step ? "bg-primary-soft text-[#1F5B3A]" : "bg-gray-100 text-ink/40"}`}>
                      {done ? <IconCheck className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <span><span className="block text-[11px] font-medium tracking-wide text-ink/45 uppercase">Step {i + 1}</span>{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <section className="rounded-[24px] bg-white p-6 shadow-[0_4px_24px_rgba(17,24,39,0.04)] md:p-8">
            {/* Wallet */}
            <div className={`mb-6 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 ${wallet ? "bg-primary-soft/50" : "border border-accent/30 bg-accent-soft/50"}`}>
              <IconWallet className={`size-5 ${wallet ? "text-[#1F5B3A]" : "text-accent"}`} />
              <p className="flex-1 text-sm">{wallet ? <>Applying with wallet <b className="font-mono">{short(wallet)}</b>; it becomes your account.</> : "Connect the wallet this role will belong to."}</p>
              {!wallet && <button type="button" onClick={() => setConnect(true)} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">Connect wallet</button>}
            </div>

            {current === "org" && (
              <div className="grid gap-5 md:grid-cols-2">
                <Input label="Registered name" className="md:col-span-2" value={f.legalName} onChange={set("legalName")} error={errors.legalName} placeholder="e.g. Uwimana Mining Cooperative" autoComplete="organization" />
                <label className="block space-y-2">
                  <span className="text-label">Type of organisation <span className="text-danger">*</span></span>
                  <Select value={f.orgType} onChange={set("orgType")} aria-label="Type of organisation">{ORG_TYPES.map((o) => <option key={o}>{o}</option>)}</Select>
                </label>
                <label className="block space-y-2">
                  <span className="text-label">Country of registration <span className="text-danger">*</span></span>
                  <Select value={f.country} onChange={set("country")} aria-label="Country">{COUNTRIES.map((o) => <option key={o}>{o}</option>)}</Select>
                </label>
                <Input label={f.country === "Rwanda" ? "TIN (RRA)" : "Company registration number"} value={f.regNo} onChange={set("regNo")} error={errors.regNo} inputMode={f.country === "Rwanda" ? "numeric" : undefined} placeholder={f.country === "Rwanda" ? "9 digits, e.g. 107654321" : ""} hint={f.country === "Rwanda" ? "As on your RDB registration certificate." : undefined} />
                <Input label={f.country === "Rwanda" ? "District" : "City"} value={f.city} onChange={set("city")} error={errors.city} placeholder={f.country === "Rwanda" ? "e.g. Rutsiro" : ""} />
                <Input label="Address" className="md:col-span-2" value={f.address} onChange={set("address")} error={errors.address} placeholder="Street, plot number or sector / cell" autoComplete="street-address" />
              </div>
            )}

            {current === "contact" && (
              <div className="grid gap-5 md:grid-cols-2">
                <Input label="Full name" value={f.contactName} onChange={set("contactName")} error={errors.contactName} autoComplete="name" />
                <Input label="Position" value={f.contactTitle} onChange={set("contactTitle")} error={errors.contactTitle} placeholder="e.g. Managing director" autoComplete="organization-title" />
                <Input label="Email" type="email" value={f.email} onChange={set("email")} error={errors.email} hint="Approval and account updates go here." autoComplete="email" />
                <Input label="Phone" type="tel" value={f.phone} onChange={set("phone")} error={errors.phone} placeholder="+250 788 123 456" autoComplete="tel" />
              </div>
            )}

            {current === "licence" && (
              <div className="grid gap-5 md:grid-cols-2">
                <Input label="Issued by" required={false} readOnly value={def.authority} className="md:col-span-2" />
                <Input label={`${def.licence} number`} value={f.licenceNo} onChange={set("licenceNo")} error={errors.licenceNo} />
                <Input label="Valid until" type="date" value={f.licenceExpiry} onChange={set("licenceExpiry")} error={errors.licenceExpiry} />
                <div className="grid gap-4 border-t border-gray-100 pt-5 md:col-span-2">
                  <p className="text-sm text-ink/65">{def.authority} checks these documents before approving.</p>
                  {def.docs.map((d) => (
                    <DocUpload key={d} label={d} file={files[d]} error={!!errors.docs && !files[d]} onPick={(file) => (setFiles((x) => ({ ...x, [d]: file })), setErrors((x) => ({ ...x, docs: undefined })))} />
                  ))}
                  {errors.docs && <p className="text-xs text-danger">{errors.docs}</p>}
                </div>
              </div>
            )}

            {current === "review" && (
              <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <p className="mb-1 text-sm font-semibold">Organisation</p>
                    <div className="divide-y divide-gray-100">
                      <Row k="Name" v={f.legalName} />
                      <Row k="Type" v={f.orgType} />
                      <Row k={f.country === "Rwanda" ? "TIN" : "Registration no."} v={f.regNo} />
                      <Row k="Location" v={`${f.city}, ${f.country}`} />
                      <Row k="Address" v={f.address} />
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-sm font-semibold">Contact</p>
                    <div className="divide-y divide-gray-100">
                      <Row k="Name" v={f.contactName} />
                      <Row k="Position" v={f.contactTitle} />
                      <Row k="Email" v={f.email} />
                      <Row k="Phone" v={f.phone} />
                      <Row k="Wallet" v={wallet ? short(wallet) : "Not connected"} />
                    </div>
                  </div>
                  {licensed && (
                    <div className="md:col-span-2">
                      <p className="mb-1 text-sm font-semibold">Licence</p>
                      <div className="divide-y divide-gray-100">
                        <Row k={def.licence!} v={f.licenceNo} />
                        <Row k="Valid until" v={f.licenceExpiry} />
                        {def.docs.map((d) => <Row key={d} k={d} v={files[d]?.name} />)}
                      </div>
                    </div>
                  )}
                </div>
                <label className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${errors.terms ? "border-danger" : "border-gray-200"}`}>
                  <input type="checkbox" checked={agreed} onChange={(e) => (setAgreed(e.target.checked), setErrors((x) => ({ ...x, terms: undefined })))} className="mt-0.5 size-4 accent-[#1F5B3A]" />
                  <span>I confirm these details are accurate, that I may act for this organisation, and that we follow MineNet&apos;s terms and the OECD due-diligence guidance for responsible mineral supply chains.</span>
                </label>
                {errors.terms && <p className="-mt-4 text-xs text-danger">{errors.terms}</p>}
              </div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-gray-100 pt-5">
              {step > 0 ? (
                <button type="button" onClick={() => setStep((n) => n - 1)} className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-5 py-3 text-[15px] font-medium hover:bg-page">
                  <IconArrowLeft className="size-4" /> Back
                </button>
              ) : <span />}
              {current === "review" ? (
                <button type="button" onClick={submit} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">
                  <IconSend className="size-4" /> {licensed ? "Submit application" : "Create account"}
                </button>
              ) : (
                <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">
                  Continue <IconArrowRight className="size-4" />
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
      {connect && <ConnectWalletModal onClose={() => setConnect(false)} />}
    </PublicShell>
  );
}
