"use client";

import { useParams } from "next/navigation";
import { NotFound } from "@/components/DetailShell";
import { useInspector } from "@/components/inspector/common";
import { WorkerReview } from "@/components/inspector/Reviews";

/** One new worker's file, verified full page in steps. */
export default function WorkerReviewPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).toUpperCase();
  const sub = useInspector().hires.find((x) => x.id === id);
  if (!sub || sub.kind !== "worker") return <NotFound what="Worker file" id={id} back="/inspector/workers" backLabel="worker onboarding" />;
  return <WorkerReview key={sub.id} sub={sub} />;
}
