"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

/** Buy requests live on-chain; this old route opens the on-chain request. */
export function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => router.replace(`/miner/marketplace/offers/${id}`), [id, router]);
  return <p className="text-sm text-ink/60">Opening the buy request…</p>;
}
