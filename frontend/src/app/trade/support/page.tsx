"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "Does accepting an offer create a binding contract?", a: "No. Accepting creates a contract draft. It becomes active only when both parties have signed, and only then is the order created." },
  { q: "Why can't I list more than a lot's eligible quantity?", a: "Offered, reserved and sold quantities must stay within the lot's eligible inventory, so the same mineral is never sold twice." },
  { q: "Is a recorded payment confirmed?", a: "No. A manual record waits for reconciliation against the bank statement, or for a connected payment provider, before it counts as settled." },
  { q: "When can an order be completed?", a: "When the full quantity is delivered, no dispute is open and every payment milestone is reconciled." },
];

export default function TradeSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for sellers and buyers, or reach the MineNet team." />;
}
