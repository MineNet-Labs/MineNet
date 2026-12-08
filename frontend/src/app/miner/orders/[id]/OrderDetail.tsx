"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { OrgGate } from "@/components/chain/HrShell";
import { OrderView } from "@/components/chain/OrderView";

/** One escrow order on-chain, with the steps the connected wallet can sign. */
export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-5">
      <Link href="/miner/orders" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Orders & escrow</Link>
      <OrgGate what="see this order">{() => <OrderView id={decodeURIComponent(id)} />}</OrgGate>
    </div>
  );
}
