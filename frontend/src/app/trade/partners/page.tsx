"use client";

import Link from "next/link";
import { useState } from "react";
import { IconCircleCheck, IconClock, IconFileText, IconMail, IconPlus, IconSend } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Field, Modal, Pagination, PrimaryButton, RowMenu, SubmitButton, formValues, inputClass, toast, usePaged } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { FOOTNOTE, FilterBar, StatGrid, THead, Td, TradeHeader, TradeStat, useTableControls } from "@/components/trade/common";
import { ContractModal } from "@/components/trade/forms";
import { nextId, update, useStore } from "@/lib/store";
import { MINERAL_PRODUCTS, pad2, usd, type Partner } from "@/lib/trade";

const TABS: Record<string, (p: Partner) => boolean> = {
  All: () => true,
  Buyers: (p) => p.kind !== "Seller",
  Sellers: (p) => p.kind !== "Buyer",
  "Pending verification": (p) => !p.verified,
};

export default function PartnersPage() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState("All");
  const [invite, setInvite] = useState(false);
  const [contract, setContract] = useState(false);
  const value = (name: string) => s.contracts.filter((c) => c.counterparty === name).reduce((n, c) => n + c.totalUsd, 0);
  const deals = (name: string) => s.contracts.filter((c) => c.counterparty === name).length;

  const { rows, controls } = useTableControls(
    s.partners.filter(TABS[tab]),
    (p) => `${p.name} ${p.city} ${p.country} ${p.minerals.join(" ")}`,
    { label: "Filter", options: Object.keys(MINERAL_PRODUCTS), get: (p) => (p.minerals.length ? p.minerals[0] : "") },
    [
      { label: "Most trade value", by: (a, b) => value(b.name) - value(a.name) },
      { label: "Name A–Z", by: (a, b) => a.name.localeCompare(b.name) },
    ],
  );
  const { rows: page, pager } = usePaged(rows, 6);

  return (
    <>
      <TradeHeader title="Buyers & Sellers" subtitle="The verified counterparties you trade with across the MineNet network." actions={<PrimaryButton icon={IconPlus} onClick={() => setInvite(true)}>Invite partner</PrimaryButton>} />

      <StatGrid>
        <TradeStat label="Buyers" value={pad2(s.partners.filter(TABS.Buyers).length)} note="Can send requests and offers" tone="violet" spark={[2, 3, 3, 4, 4, 5, 5]} />
        <TradeStat label="Sellers" value={pad2(s.partners.filter(TABS.Sellers).length)} note="Publishing eligible lots" spark={[2, 2, 3, 3, 4, 4, 5]} />
        <TradeStat label="Pending verification" value={pad2(s.partners.filter((p) => !p.verified).length)} note="Cannot sign contracts yet" tone="orange" spark={[1, 1, 2, 1, 2, 1, 1]} />
        <TradeStat label="Contracted value" value={usd(s.contracts.reduce((n, c) => n + c.totalUsd, 0))} note="All counterparties" tone="red" spark={[2, 3, 3, 5, 4, 6, 7]} />
      </StatGrid>

      <FilterBar tabs={Object.keys(TABS)} value={tab} onChange={setTab} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Counterparties</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Organisation", "Role", "Location", "Minerals", "Contracts", "Value", "Status", ""]} />
            <tbody>
              {page.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 text-[13px] last:border-0">
                  <Td strong>{p.name}<span className="block text-xs font-normal text-ink/60">{p.contact} · since {p.since}</span></Td>
                  <Td>{p.kind}</Td>
                  <Td>{p.city}, {p.country}</Td>
                  <Td>{p.minerals.join(", ")}</Td>
                  <Td>{deals(p.name) ? <Link href={`/trade/contracts`} className="hover:underline">{deals(p.name)}</Link> : "—"}</Td>
                  <Td>{value(p.name) ? usd(value(p.name)) : "—"}</Td>
                  <Td>{p.verified ? <span className="flex items-center gap-1 text-[#1F5B3A]"><IconCircleCheck className="size-4" /> Verified</span> : <span className="flex items-center gap-1 text-accent"><IconClock className="size-4" /> Pending</span>}</Td>
                  <td className="px-2 text-right">
                    <RowMenu
                      items={[
                        { label: "Email", icon: IconMail, onClick: () => window.open(`mailto:${p.email}`) },
                        ...(p.verified && p.kind !== "Seller" ? [{ label: "Create contract", icon: IconFileText, onClick: () => setContract(true) }] : []),
                        ...(!p.verified ? [{ label: "Resend verification", icon: IconSend, onClick: () => toast(`Verification request resent to ${p.email}`) }] : []),
                      ]}
                    />
                  </td>
                </tr>
              ))}
              {page.length === 0 && <tr><td colSpan={8} className="px-3 py-6 text-center text-sm text-ink/60">No partners here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="partners" />
      </Card>
      {FOOTNOTE}

      {invite && (
        <Modal title="Invite partner" subtitle="They join as pending until their organisation is verified." onClose={() => setInvite(false)} footer={<><CancelButton onClick={() => setInvite(false)} /><SubmitButton form="invite-form">Send invite</SubmitButton></>}>
          <form
            id="invite-form"
            className="grid grid-cols-2 gap-4"
            onSubmit={(e) => {
              const v = formValues(e);
              update((x) => ({ partners: [...x.partners, { id: nextId(x.partners.map((p) => p.id), "PT-", 3), name: v.name, kind: v.kind as Partner["kind"], country: v.country, city: v.city, verified: false, since: "Nov 2026", contact: v.contact, email: v.email, minerals: [v.mineral] }] }));
              toast(`Invite sent to ${v.email}`);
              setInvite(false);
            }}
          >
            <Field label="Organisation" className="col-span-2"><input name="name" required className={inputClass} /></Field>
            <Field label="Role"><Select name="kind" defaultValue="Buyer">{["Buyer", "Seller", "Buyer & seller"].map((k) => <option key={k}>{k}</option>)}</Select></Field>
            <Field label="Main mineral"><Select name="mineral" defaultValue="Gold">{Object.keys(MINERAL_PRODUCTS).map((m) => <option key={m}>{m}</option>)}</Select></Field>
            <Field label="Contact name"><input name="contact" required className={inputClass} /></Field>
            <Field label="Email"><input name="email" type="email" required className={inputClass} /></Field>
            <Field label="City"><input name="city" required className={inputClass} /></Field>
            <Field label="Country"><input name="country" required defaultValue="Rwanda" className={inputClass} /></Field>
          </form>
        </Modal>
      )}
      {contract && <ContractModal onClose={() => setContract(false)} />}
    </>
  );
}
