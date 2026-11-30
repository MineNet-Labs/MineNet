"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { NotFound } from "@/components/DetailShell";
import { useCustoms } from "@/components/customs/common";
import { ConsignmentReview } from "@/components/customs/ConsignmentReview";
import { ensureCase, startReview } from "@/lib/customs";

/** One export consignment, reviewed full page in steps. Opening a new one starts its review. */
export default function ConsignmentReviewPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).toUpperCase();
  const row = useCustoms().rows.find((r) => r.d.id === id);
  const stage = row?.stage;

  useEffect(() => {
    if (!stage) return;
    ensureCase(id);
    if (stage === "New") startReview(id);
  }, [id, stage]);

  if (!row) return <NotFound what="Consignment" id={id} back="/customs/consignments" backLabel="export consignments" />;
  if (!row.c) return <div className="h-64 animate-pulse rounded-[22px] bg-white" />;
  return <ConsignmentReview key={row.d.id} d={row.d} c={row.c} stage={row.stage} />;
}
