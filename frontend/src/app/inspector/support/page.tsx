"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "What happens when I approve a production report?", a: "The verified weight becomes an official extraction record for that site and mineral. It counts toward the site's licensed extraction cap and lets the company register lots against it. Your decision is signed with your seat wallet and its hash is anchored on Base." },
  { q: "Why is Approve greyed out?", a: "One of the automatic checks failed: for example the weight differs from the weighbridge ticket by more than 2%, the cap would be exceeded, or a licence has expired. Return it to the site, flag it to the auditor, or for production verify a lower weight that fits the cap." },
  { q: "Return to site or flag to the auditor?", a: "Return it when the site made a mistake it can fix (unreadable ticket, wet ore). Flag it when something looks wrong on purpose: implausible output, tampered seals, badge sharing. A flagged item stays on internal hold until the auditor releases it back to you or upholds it." },
  { q: "Why can't I make a worker Active myself?", a: "Signing a hire commits the site's salary budget, so the company signs it on-chain. You verify the ID, contract and licence; the verified file goes to the owner's approvals." },
  { q: "Is an Internal_Quality_Hold the same as an RMB quarantine?", a: "No. Your hold keeps the lot inside the company until the internal auditor decides. A regulatory quarantine is a passport flag only the government inspector (RMB) can raise and resolve." },
  { q: "What do the weight limits mean?", a: "Up to ±0.5% between the scale and the declared weight passes. Between 0.5% and 2% is flagged for your judgement. Above 2% the contract refuses it." },
  { q: "Who sees my rejection reason?", a: "The site manager or HR who filed it, and the company owner. It also stays in Inspection History, which is read-only." },
  { q: "Why does a decision show “Anchoring…”?", a: "The transaction has been sent but is not confirmed yet. MineNet never shows a pending transaction as confirmed." },
];

export default function InspectorSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for site inspectors, or reach the MineNet team." />;
}
