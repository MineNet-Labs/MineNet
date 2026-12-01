"use client";

import { useParams } from "next/navigation";
import { NotFound } from "@/components/DetailShell";
import { useInspector } from "@/components/inspector/common";
import { ProductionReview } from "@/components/inspector/Reviews";

/** One production report, reviewed full page in steps. */
export default function ProductionReviewPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).toUpperCase();
  const sub = useInspector().reports.find((x) => x.id === id);
  if (!sub || sub.kind !== "production") return <NotFound what="Production report" id={id} back="/inspector/queue" backLabel="production reports" />;
  return <ProductionReview key={sub.id} sub={sub} />;
}
