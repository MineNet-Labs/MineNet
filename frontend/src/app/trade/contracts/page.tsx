"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Pagination, PrimaryButton, usePaged } from "@/components/ui";
import { FOOTNOTE, FilterBar, NoteCard, RowLink, StatGrid, StatusBadge, THead, Td, TradeHeader, TradeStat, contractTone, useTableControls } from "@/components/trade/common";
import { ContractModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { daysUntil } from "@/lib/domain";
import { parseDate } from "@/lib/data";
import { kgs, pad2, usd, type Contract } from "@/lib/trade";

const TABS: Record<string, (c: Contract) => boolean> = {
  "All contracts": () => true,
  Draft: (c) => c.status === "Draft",
  "In review": (c) => c.status === "In review",
  "Awaiting signatures": (c) => c.status === "Awaiting signatures",
  Active: (c) => c.status === "Active" || c.status === "Partially fulfilled",
  Fulfilled: (c) => c.status === "Fulfilled",
  Disputed: (c) => c.status === "Disputed",
};

export default function ContractsPage() {
  const q = useSearchParams();
  const router = useRouter();
  const all = useStore((s) => s.contracts);
  const [tab, setTab] = useState(q.get("tab") && TABS[q.get("tab")!] ? q.get("tab")! : "All contracts");
  const [open, setOpen] = useState(false);
  const live = all.filter((c) => c.status === "Active" || c.status === "Partially fulfilled");
  const due = live.filter((c) => daysUntil(c.termEnds) <= 14);

  const { rows, controls } = useTableControls(
    all.filter(TABS[tab]),
    (c) => `${c.id} ${c.type} ${c.counterparty} ${c.mineral}`,
    { label: "Filter", options: [...new Set(all.map((c) => c.counterparty))], get: (c) => c.counterparty },
    [
      { label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) },
      { label: "Term ends soonest", by: (a, b) => parseDate(a.termEnds) - parseDate(b.termEnds) },
      { label: "Highest value", by: (a, b) => b.totalUsd - a.totalUsd },
    ],
  );
  const { rows: page, pager } = usePaged(rows, 6);

  return (
    <>
      <TradeHeader title="B2B Contracts" subtitle="Shared agreements. Clear obligations. One trusted history." actions={<><DateRange /><PrimaryButton icon={IconPlus} onClick={() => setOpen(true)}>Create Contract</PrimaryButton></>} />

      <StatGrid>
        <TradeStat href="/trade/contracts?tab=Active" label="Active contracts" value={pad2(live.length)} note="Shared by buyer and seller" tone="violet" spark={[2, 4, 3, 5, 4, 6, 5]} />
        <TradeStat label="Awaiting signatures" value={pad2(all.filter((c) => c.status === "Awaiting signatures").length)} note="Requires configured confirmation" spark={[3, 3, 4, 3, 5, 4, 6]} />
        <TradeStat label="Due for fulfilment" value={pad2(due.length)} note="Next 14 days" tone="orange" spark={[2, 3, 2, 4, 5, 4, 6]} />
        <TradeStat label="Open disputes" value={pad2(all.filter((c) => c.status === "Disputed").length)} note="Evidence and resolution tracked" tone="red" spark={[1, 2, 1, 3, 2, 4, 5]} />
      </StatGrid>

      <FilterBar tabs={Object.keys(TABS)} value={tab} onChange={setTab} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Shared B2B agreements</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Reference / type", "Counterparty", "Mineral / quantity", "Total / USD", "Term ends", "Status"]} />
            <tbody>
              {page.map((c) => (
                <RowLink key={c.id} href={`/trade/contracts/${c.id}`}>
                  <Td strong>{c.id} · {c.type}</Td>
                  <Td>{c.counterparty}</Td>
                  <Td>{c.mineral} · {kgs(c.qtyKg)}</Td>
                  <Td>{usd(c.totalUsd)}</Td>
                  <Td>{c.termEnds}</Td>
                  <Td><StatusBadge tone={contractTone[c.status]}>{c.status}</StatusBadge></Td>
                </RowLink>
              ))}
              {page.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-sm text-ink/60">No contracts here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="records" />
      </Card>

      <NoteCard title="One agreement, role-specific actions">Private drafts and notes remain private. Agreed terms, amendments and event history are shared with authorized parties only.</NoteCard>
      {FOOTNOTE}
      {open && <ContractModal onClose={() => setOpen(false)} onCreated={(id) => router.push(`/trade/contracts/${id}`)} />}
    </>
  );
}
