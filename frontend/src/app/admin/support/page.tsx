"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "Who can I give a role to?", a: "Only regulators. You onboard each regulator account under its institution (RMB, RRA, RURA or BNR). Every other participant is licensed by the institution you set for its role on Roles & Authorities." },
  { q: "Why can't I suspend a company?", a: "Suspension is a regulator power (suspend, suspendOrg), so a company can only be blocked by the authority that licensed it. You can revoke a regulator account, renew its term, or retire a whole role." },
  { q: "What happens when a regulator's term ends?", a: "The term is the licence expiry on their account: after it, isAuthorized returns false and they can no longer act. Renew it with the new appointment letter before it ends." },
  { q: "What does retiring a role do?", a: "Every account holding it loses all of that role's actions at once, and it can no longer be granted (setParticipantRole). Re-enabling restores them." },
  { q: "Why is REGULATOR locked on Roles & Authorities?", a: "The REGULATOR role can't be delegated: regulators never create regulators. Only the admin multisig can." },
];

export default function AdminSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for the protocol admin, or reach the MineNet team." />;
}
