"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Lots are handled from the list on-chain; old detail links lead there. */
export default function Redirect() {
  const router = useRouter();
  useEffect(() => router.replace("/warehouse/receiving"), [router]);
  return <p className="text-sm text-ink/60">Opening…</p>;
}
