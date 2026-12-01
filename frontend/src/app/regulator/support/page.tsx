"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "Which sites can I see?", a: "The licensed concessions in the districts the inspectorate deployed you to (InspectionRegistry). You never inspect a site or lot of an organisation you are linked to." },
  { q: "What does a provisional suspension do?", a: "It stops mining at the site at once (MineSiteRegistry.suspendSite): the company's inspector can no longer approve production there and the company cannot reactivate the site. You lift it after verifying the remediation and recording a passing re-inspection (liftSuspension)." },
  { q: "How is a quarantine different from the company's quality hold?", a: "Your quarantine hard-locks the lot on-chain (LotPassport.freezeLot): nobody can move, blend, list or sell it until you lift it. The company's Internal_Quality_Hold only keeps it inside the company until their auditor decides." },
  { q: "Can I see workers' HR files?", a: "No. You see aggregated statutory data: mandatory technical staff, RSSB and insurance coverage, age checks and live headcount. Day-to-day HR stays with the company." },
  { q: "What does Verify on the ledger prove?", a: "It recomputes the hash of the company's record as it is today and compares it with the hash anchored at the time. A mismatch means the record changed after it was anchored." },
];

export default function RegulatorSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for RMB inspectors, or reach the MineNet team." />;
}
