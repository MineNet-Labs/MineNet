"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

/** A lot's detail is its on-chain passport. */
export default function WarehouseLotRedirect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => router.replace(`/explorer/lot/${id}`), [id, router]);
  return <p className="text-sm text-ink/60">Opening the lot passport…</p>;
}
