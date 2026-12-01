"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "What happens if the weight doesn't match?", a: "If the net weight differs from the dispatched weight by more than 0.5%, or the seal doesn't match, the lot goes to quarantine and a case opens automatically. It can't be released until a supervisor resolves it." },
  { q: "Why is a release blocked?", a: "The release page lists every check: the requester must own the lot, the buyer's escrow must be released, there must be no open hold, the receipt must not be pledged, and storage fees must be paid. A manager can override the fee check." },
  { q: "How are storage fees worked out?", a: "Each depositor has a rate in RWF per kg per day. Monthly invoices use the kilograms each depositor has in store. Unpaid invoices turn overdue on their due date and block releases." },
  { q: "What is a warehouse receipt?", a: "A title document for a stored lot, recorded on-chain when the lot is received. The owner can pledge it to a lender; the lot can't leave until the lender confirms the loan is repaid." },
  { q: "Why can't I receive goods?", a: "Receiving stops while the bonded storage licence is expired. Upload the renewal under Documents." },
];

export default function WarehouseSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for warehouse staff, or reach the MineNet team." />;
}
