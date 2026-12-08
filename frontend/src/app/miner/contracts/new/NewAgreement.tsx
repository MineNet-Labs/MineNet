"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Agreements are proposed on-chain from the Supply agreements page; old links lead there. */
export function NewAgreement() {
  const router = useRouter();
  useEffect(() => router.replace("/miner/contracts"), [router]);
  return <p className="text-sm text-ink/60">Opening supply agreements…</p>;
}
