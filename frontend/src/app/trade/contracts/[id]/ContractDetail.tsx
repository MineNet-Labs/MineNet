"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Supply agreements are managed in one list on-chain; old detail links lead there. */
export function ContractDetail() {
  const router = useRouter();
  useEffect(() => router.replace("/trade/contracts"), [router]);
  return <p className="text-sm text-ink/60">Opening supply agreements…</p>;
}
