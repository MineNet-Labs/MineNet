"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

/** A consignment's detail is its lot passport on-chain. */
export default function CustomsConsignmentRedirect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => router.replace(`/explorer/lot/${id}`), [id, router]);
  return <p className="text-sm text-ink/60">Opening the lot passport…</p>;
}
