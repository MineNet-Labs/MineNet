"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "What happens when an inspection fails?", a: "The facility goes under review and a high-severity case is opened with your findings, so the corrective action is tracked until you close it." },
  { q: "Can I approve a record without checking it?", a: "No. Every check on the record must be marked before Approve is available, and a failed check means it can only be rejected." },
  { q: "Where does the audit trail come from?", a: "From the shipments, processing, refinery and export records of the lot, plus every verification and case decision. Search any lot, shipment, batch or declaration ID." },
  { q: "What does suspending a facility do?", a: "It is marked suspended and the operator is notified. Clear it to operate again once the case is resolved." },
];

export default function ComplianceSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for auditors and compliance officers, or reach the MineNet team." />;
}
