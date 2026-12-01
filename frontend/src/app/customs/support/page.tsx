"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "Why is Approve Export Clearance disabled?", a: "At least one blocking check failed: a missing or expired certificate, an unpaid royalty or RRA receipt, tags not scanned or not matching, a weight above 2% off, an inactive origin site, or a flag on the lot. The contract would refuse the release (CustomsReleased) in those cases." },
  { q: "What do the two flags mean?", a: "Internal_Quality_Hold is the mining company's own hold; Regulatory_Quarantine_Flag is RMB's on-chain freeze. Either one blocks clearance. Only RMB can lift a quarantine." },
  { q: "What is the difference between a hold and a seizure?", a: "Both place a customs hold on-chain (SupplyChain.placeCustomsHold): the contract refuses release and exit until customs lifts it, and only customs can lift it. A seizure is also referred to RMB, which can freeze the lot with a regulatory quarantine." },
  { q: "What happens at border exit?", a: "You record the customs seal, airway bill or bill of lading and the flight or truck, and sign the BorderExit checkpoint yourself (as the customs authority). The lot becomes Cleared_And_Exported on-chain and custody passes to the international carrier." },
  { q: "Where do declarations come from?", a: "Licensed exporters file them (supply portal, Export). Their clearing agent's declaration is accepted on-chain only when the RMB export permit and ICGLR certificate are valid." },
];

export default function CustomsSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for customs officers, or reach the MineNet team." />;
}
