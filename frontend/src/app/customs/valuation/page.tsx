"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Royalty and export-tax receipts are ROYALTY_RECEIPT certificates on-chain, verified on the Certificates page. */
export default function CustomsValuationRedirect() {
  const router = useRouter();
  useEffect(() => router.replace("/customs/certificates"), [router]);
  return <p className="text-sm text-ink/60">Royalty receipts are checked with the lot certificates…</p>;
}
