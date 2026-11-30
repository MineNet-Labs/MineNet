"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft, IconArrowRight, IconClock, IconFileCheck, IconFileText, IconHourglass, IconShieldCheck, IconUpload, IconWallet, IconX } from "@tabler/icons-react";
import { CancelButton, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { PublicShell } from "@/components/landing/PublicShell";
import { ConnectWalletModal } from "@/components/wallet/ConnectWallet";
import { update, useStore } from "@/lib/store";
import { PORTAL, approveMyRole, approvedRole, pendingRole, requestRole, short, type PortalRole } from "@/lib/wallet";

type RoleDef = { role: PortalRole; text: string; authority?: string; time: string; docs: string[] };

const INSTANT: RoleDef[] = [
  { role: "Buyer", text: "Browse eligible minerals, send requests and offers. Verification is asked before you sign a contract.", time: "Instant", docs: [] },
];
const APPROVAL: RoleDef[] = [
  { role: "Miner", text: "Run sites, record extraction, register lots and sell them.", authority: "Rwanda Mines, Petroleum and Gas Board (RMB)", time: "10–15 working days", docs: ["Mining licence", "RDB company registration certificate", "RRA tax clearance certificate", "Environmental impact certificate (REMA)"] },
  { role: "Transporter", text: "Carry sealed lots between sites, warehouses and buyers.", authority: "Rwanda Utilities Regulatory Authority (RURA)", time: "3–7 working days", docs: ["Transport operator licence", "Business registration certificate", "RRA tax clearance certificate", "Vehicle insurance certificate"] },
  { role: "Warehouse", text: "Store lots and record what comes in and goes out.", authority: "Rwanda Revenue Authority (RRA)", time: "5–10 working days", docs: ["Bonded storage licence", "Business registration certificate", "RRA tax clearance certificate"] },
  { role: "Refinery", text: "Refine concentrates and certify purity.", authority: "Rwanda Standards Board (RSB)", time: "10–15 working days", docs: ["Refinery licence", "Assay lab accreditation", "RRA tax clearance certificate", "Environmental impact certificate (REMA)"] },
  { role: "Insurer", text: "Quote cover for lots in storage and transit, and settle claims.", authority: "National Bank of Rwanda (BNR)", time: "10–15 working days", docs: ["Insurance licence (BNR)", "Business registration certificate", "RRA tax clearance certificate"] },
  { role: "Compliance", text: "Inspect facilities, verify records and follow cases.", authority: "Rwanda Mines, Petroleum and Gas Board (RMB)", time: "Appointment", docs: ["Appointment letter", "Staff ID"] },
];

const MAX_MB = 10;
type Picked = Record<string, File | undefined>;

/** One required document: drop or pick a PDF / image; shows the chosen file. */
function DocUpload({ label, file, onPick }: { label: string; file?: File; onPick: (f?: File) => void }) {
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
          className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-4 text-sm transition ${drag ? "border-[#1F5B3A] bg-primary-soft/40" : "border-gray-200 hover:border-[#1F5B3A]/50"}`}
        >
          <IconUpload className="size-5 text-[#1F5B3A]" />
          <span className="flex-1"><b className="font-medium text-[#1F5B3A]">Upload</b> or drag the file here<span className="block text-xs text-ink/55">PDF, JPG or PNG, up to {MAX_MB} MB</span></span>
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => take(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}

function RoleCard({ r, onPick, current }: { r: RoleDef; onPick: () => void; current?: boolean }) {
  const instant = !r.authority;
  return (
    <div className={`flex flex-col rounded-[22px] border bg-white p-5 ${current ? "border-[#1F5B3A]" : "border-gray-200"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-sans text-lg font-semibold">{r.role}</h3>
          <p className="mt-1 text-sm text-ink/70">{r.text}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${instant ? "border border-[#1F5B3A]/30 bg-primary-soft text-[#1F5B3A]" : "border border-accent/30 bg-accent-soft text-[#9a4a12]"}`}>{instant ? "Instant" : "Needs approval"}</span>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-ink/70 sm:grid-cols-2">
        <span className="flex items-start gap-2"><IconShieldCheck className="mt-0.5 size-4 shrink-0" /> {r.authority ?? "No review"}</span>
        <span className="flex items-start gap-2"><IconClock className="mt-0.5 size-4 shrink-0" /> {r.time}</span>
        {r.docs.length > 0 && <span className="flex items-start gap-2 sm:col-span-2"><IconFileText className="mt-0.5 size-4 shrink-0" /> {r.docs.join(" · ")}</span>}
      </div>
      <button onClick={onPick} className="mt-5 w-full rounded-full border border-gray-200 py-3 font-medium hover:border-[#1F5B3A] hover:bg-primary-soft/40">{instant ? "Select" : "Request this role"}</button>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const s = useStore((x) => x);
  const [pick, setPick] = useState<RoleDef | null>(null);
  const [connect, setConnect] = useState<RoleDef | null>(null);
  const [files, setFiles] = useState<Picked>({});
  const approved = approvedRole(s);
  const pending = pendingRole(s);

  const choose = (r: RoleDef) => (s.walletAddress ? setPick(r) : setConnect(r));

  return (
    <PublicShell footer={false}>
      <div className="mx-auto max-w-[1120px] px-5 py-10">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium shadow-sm hover:bg-page">
          <IconArrowLeft className="size-5" /> Back to home
        </Link>
        <h1 className="text-[36px] font-bold">Choose your role</h1>
        <p className="mt-2 text-ink/70">Your wallet is your account. Pick the role you work in; roles that need a licence are reviewed by the authority for that role.</p>

        {!s.walletAddress && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] bg-white p-5 shadow-[0_4px_24px_rgba(17,24,39,0.04)]">
            <IconWallet className="size-6 text-[#1F5B3A]" />
            <p className="flex-1 text-sm">Connect a wallet first: the role is tied to its address.</p>
            <button onClick={() => setConnect({ ...INSTANT[0] })} className="rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white">Connect wallet</button>
          </div>
        )}
        {pending && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] border border-accent/30 bg-accent-soft/60 p-5">
            <IconHourglass className="size-6 text-accent" />
            <div className="flex-1 text-sm">
              <p className="font-semibold">{pending.role} request under review</p>
              <p className="text-ink/70">Sent {pending.requested} from {short(pending.address)} for {pending.org}{pending.files?.length ? ` with ${pending.files.length} documents` : ""}. We&apos;ll email {pending.email} once it&apos;s approved; then just come back and connect this wallet to go straight in.</p>
            </div>
            <button onClick={() => (approveMyRole(), toast("Approved (demo)", "info"))} className="rounded-full border border-accent px-4 py-2 text-sm text-accent">Demo: approve now</button>
          </div>
        )}
        {approved && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] border border-[#1F5B3A]/30 bg-primary-soft/60 p-5">
            <IconShieldCheck className="size-6 text-[#1F5B3A]" />
            <p className="flex-1 text-sm"><b>{approved.role}</b> approved for {short(approved.address)}.</p>
            <Link href={PORTAL[approved.role]} className="inline-flex items-center gap-1 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white">Open your workspace <IconArrowRight className="size-4" /></Link>
          </div>
        )}

        <h2 className="mt-10 font-sans text-xl font-semibold">Start right away</h2>
        <p className="text-sm text-ink/60">Pick it and begin.</p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {INSTANT.map((r) => <RoleCard key={r.role} r={r} current={approved?.role === r.role} onPick={() => choose(r)} />)}
          {/* Beside the buyer card: how a licensed role gets approved. */}
          <div className="rounded-[22px] bg-primary-soft/50 p-5">
            <h3 className="font-sans text-lg font-semibold">How approval works</h3>
            <ol className="mt-3 space-y-3 text-sm text-ink/75">
              {[
                [IconWallet, "Connect your wallet; its address becomes your account."],
                [IconUpload, "Pick your role and upload the documents it needs."],
                [IconShieldCheck, "The authority for that role reviews and approves them."],
                [IconArrowRight, "Come back and connect the same wallet: you go straight in."],
              ].map(([Icon, t], i) => {
                const I = Icon as typeof IconWallet;
                return (
                  <li key={i} className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white"><I className="size-4 text-[#1F5B3A]" /></span>
                    <span className="pt-1.5">{t as string}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <h2 className="mt-10 font-sans text-xl font-semibold">Needs approval</h2>
        <p className="text-sm text-ink/60">Request it with your documents; the authority for that role reviews it.</p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">{APPROVAL.map((r) => <RoleCard key={r.role} r={r} current={(approved ?? pending)?.role === r.role} onPick={() => choose(r)} />)}</div>
      </div>

      {connect && <ConnectWalletModal onClose={() => setConnect(null)} onConnected={() => setPick(connect)} />}
      {pick && (
        <Modal title={pick.authority ? `Request the ${pick.role} role` : `Start as ${pick.role}`} subtitle={pick.authority ? `Reviewed by ${pick.authority} · ${pick.time}` : "No review needed."} onClose={() => (setPick(null), setFiles({}))} footer={<><CancelButton onClick={() => setPick(null)} /><SubmitButton form="role-form">{pick.authority ? "Send request" : "Start"}</SubmitButton></>}>
          <form
            id="role-form"
            className="grid gap-4"
            onSubmit={(e) => {
              const missing = pick.docs.filter((d) => !files[d]);
              if (missing.length) {
                e.preventDefault();
                return toast(`Upload: ${missing.join(", ")}`, "error");
              }
              const v = formValues(e);
              requestRole({ role: pick.role, org: v.org, email: v.email, docs: pick.docs, files: pick.docs.map((d) => ({ doc: d, name: files[d]!.name, size: files[d]!.size })) });
              setFiles({});
              if (pick.role === "Buyer") update(() => ({ tradeWorkspace: "buyer" }));
              setPick(null);
              if (!pick.authority) {
                toast(`Welcome, you're in as ${pick.role}`);
                router.push(PORTAL[pick.role]);
              } else toast(`Request sent to ${pick.authority}`);
            }}
          >
            <Field label="Wallet"><input readOnly value={s.walletAddress} className={`${inputClass} bg-page font-mono text-sm`} /></Field>
            <Field label={pick.authority ? "Organisation" : "Name or organisation"}><input name="org" required className={inputClass} /></Field>
            <Field label="Email for updates"><input name="email" type="email" required className={inputClass} /></Field>
            {pick.docs.length > 0 && (
              <div className="grid gap-4 border-t border-gray-100 pt-4">
                <p className="text-sm text-ink/65">Required documents. {pick.authority} checks them before approving.</p>
                {pick.docs.map((d) => <DocUpload key={d} label={d} file={files[d]} onPick={(f) => setFiles((x) => ({ ...x, [d]: f }))} />)}
              </div>
            )}
          </form>
        </Modal>
      )}
    </PublicShell>
  );
}
