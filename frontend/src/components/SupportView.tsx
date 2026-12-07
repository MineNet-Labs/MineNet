"use client";

import { useState } from "react";
import { Select } from "@/components/ui/Select";
import { IconChevronDown, IconHeadphones, IconMail, IconMessage, IconPhone, IconUser, IconSend } from "@tabler/icons-react";
import { Card, CardTitle, Field, PageHeader, inputClass, toast } from "@/components/ui";
import { Split } from "@/components/Split";
import { useStore } from "@/lib/store";
import { approvedRole, short } from "@/lib/wallet";
import type { AppData } from "@/lib/data";

/** The signed-in account, from the connected wallet and its role registration. */
let lastAccount: { key: string; value: { wallet: string; role?: string; org: string } } | null = null;
function useShallowAccount(s: AppData) {
  const r = approvedRole(s);
  const value = { wallet: s.walletAddress, role: r?.role, org: s.org.name || r?.org || "" };
  const key = JSON.stringify(value);
  if (lastAccount?.key !== key) lastAccount = { key, value };
  return lastAccount.value;
}

export type Faq = { q: string; a: string };

/** Support page shared by every portal: FAQs plus a message form. */
export function SupportView({ faqs, subtitle = "Answers to common questions, or reach the MineNet team directly." }: { faqs: Faq[]; subtitle?: string }) {
  const account = useStore(useShallowAccount);
  const [open, setOpen] = useState<number | null>(0);
  const [sent, setSent] = useState(false);

  return (
    <>
      <PageHeader title="Support" subtitle={subtitle} />

      <Split cols="xl:grid-cols-[1fr_400px]">
        <Card className="p-5">
          <CardTitle icon={IconMessage}>Frequently asked questions</CardTitle>
          <ul className="mt-4 divide-y divide-gray-100">
            {faqs.map((f, i) => (
              <li key={f.q}>
                <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium">
                  {f.q}
                  <IconChevronDown className={`size-5 shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
                </button>
                {open === i && <p className="pb-4 text-sm leading-relaxed text-ink/75">{f.a}</p>}
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconHeadphones}>Contact support</CardTitle>
            {sent ? (
              <p className="mt-4 rounded-xl bg-primary-soft px-4 py-3 text-sm text-[#1F5B3A]">
                Thanks — your message was sent. We usually reply within one working day.
              </p>
            ) : (
              <form
                className="mt-4 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                  toast("Support request sent");
                }}
              >
                <Field label="Topic">
                  <Select required defaultValue="" className={inputClass}>
                    <option value="" disabled>Select a topic</option>
                    <option>Lots & inspections</option>
                    <option>Marketplace & offers</option>
                    <option>Payments</option>
                    <option>Workers & access</option>
                    <option>Something else</option>
                  </Select>
                </Field>
                <Field label="Message">
                  <textarea required rows={4} className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#1F5B3A]" />
                </Field>
                <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1F5B3A] py-3 text-[15px] font-medium text-white hover:bg-primary">
                  <IconSend className="size-4" /> Send message
                </button>
              </form>
            )}
            <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm">
              <a href="mailto:help@minenet.rw" className="flex items-center gap-2 hover:text-[#1F5B3A]"><IconMail className="size-4" /> help@minenet.rw</a>
              <a href="tel:+250788000000" className="flex items-center gap-2 hover:text-[#1F5B3A]"><IconPhone className="size-4" /> +250 788 000 000</a>
            </div>
          </Card>

          <Card className="p-5">
            <CardTitle icon={IconMessage}>Service status</CardTitle>
            <ul className="mt-4 space-y-2.5 text-sm">
              {["Portal and records", "Notifications and email", "Document downloads", "Payments reconciliation"].map((s) => (
                <li key={s} className="flex items-center justify-between gap-3">
                  <span>{s}</span>
                  <span className="flex items-center gap-1.5 text-[#1F5B3A]"><i className="size-2 rounded-full bg-[#1F5B3A]" /> Operational</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink/60">Support hours: Mon–Fri, 08:00–18:00 (Africa/Kigali)</p>
          </Card>

          <Card id="account" className="p-6">
            <CardTitle icon={IconUser}>My account</CardTitle>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-ink/60">Wallet</dt><dd className="font-mono font-medium">{account.wallet ? short(account.wallet) : "Not connected"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink/60">Role</dt><dd className="font-medium">{account.role ?? "Not registered"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink/60">Organisation</dt><dd className="font-medium">{account.org || "Not set"}</dd></div>
            </dl>
          </Card>
        </div>
      </Split>
    </>
  );
}
