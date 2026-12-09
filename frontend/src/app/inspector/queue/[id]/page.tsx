"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reviews are signed from the list on-chain; old detail links lead there. */
export default function Redirect() {
  const router = useRouter();
  useEffect(() => router.replace("/inspector/queue"), [router]);
  return <p className="text-sm text-ink/60">Opening…</p>;
}
