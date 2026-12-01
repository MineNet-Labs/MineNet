"use client";

import { useParams } from "next/navigation";
import { NotFound } from "@/components/DetailShell";
import { useInspector } from "@/components/inspector/common";
import { LotReview } from "@/components/inspector/Reviews";

/** One lot QC check, inspected full page in steps. */
export default function LotReviewPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).toUpperCase();
  const check = useInspector().lotChecks.find((x) => x.id === id);
  if (!check) return <NotFound what="Lot check" id={id} back="/inspector/lots" backLabel="lots" />;
  return <LotReview key={check.id} check={check} />;
}
