"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AgreementBuilder } from "@/components/AgreementBuilder";
import { Card } from "@/components/ui";
import { useStore } from "@/lib/store";

/** New agreement, or the draft named in ?draft= (only drafts can be edited). */
export function NewAgreement() {
  const id = useSearchParams().get("draft");
  const draft = useStore((s) => (id ? s.offtakes.find((o) => o.id === id) : undefined));
  if (id && (!draft || draft.status !== "Draft")) {
    return (
      <Card className="p-8 text-center">
        <p className="font-semibold">{draft ? `${id} has already been sent` : `Draft ${id} not found`}</p>
        <p className="mt-1 text-sm text-ink/60">Only drafts can be edited.</p>
        <Link href="/miner/contracts" className="mt-4 inline-block font-medium text-[#1F5B3A] hover:underline">Back to Contracts & Buyers</Link>
      </Card>
    );
  }
  return <AgreementBuilder key={id ?? "new"} draft={draft} />;
}
