"use client";

import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { TH } from "@/components/widgets";
import { CRUMB } from "@/components/regulator/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { LotOversight } from "@/components/chain/RegulatorDesk";
import { fmtGrams, humanize, useSubgraph } from "@/lib/subgraph";

type Balance = { id: string; mineralName: string; extracted: string; lotted: string; ceiling: string | null; site: { id: string; district: string; status: string } };

/** Chain of custody on-chain: flags to rule on, regulatory freezes, and extraction against what was lotted. */
export default function TraceabilityPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Mineral Traceability" subtitle="Every lot's passport on Base Sepolia: rule on flags, freeze or release lots (LotPassport), and compare recorded extraction with what was lotted at each site." />
      <ChainGate what="act as a regulator">
        <div className="grid gap-5">
          <MassBalance />
          <LotOversight />
        </div>
      </ChainGate>
    </>
  );
}

function MassBalance() {
  const { data, isLoading } = useSubgraph<{ siteMinerals: Balance[] }>(["regulator-mass-balance"], `{ siteMinerals(first: 500) { id mineralName extracted lotted ceiling site { id district status } } }`, {}, { refetchMs: 30_000 });
  const rows = (data?.siteMinerals ?? []).filter((m) => m.extracted !== "0" || m.lotted !== "0");
  return (
    <Card className="pt-5">
      <h2 className="px-5 text-lg font-semibold">Extraction vs lotted</h2>
      <p className="mt-1 px-5 text-sm text-ink/65">Lots can only be registered against recorded extraction, so lotted never exceeds extracted on-chain. A large unlotted balance is stock still at the site.</p>
      {isLoading ? <p className="px-5 py-6 text-sm text-ink/60">Reading…</p> : rows.length === 0 ? <div className="px-5 pb-5"><Empty>No extraction recorded yet.</Empty></div> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <TH cols={["Site", "Mineral", "Extracted", "Lotted", "At site", "Ceiling"]} />
            <tbody>
              {rows.map((m) => {
                const over = m.ceiling && BigInt(m.extracted) > BigInt(m.ceiling);
                return (
                  <tr key={m.id} className="border-t border-gray-100">
                    <td className="px-3 py-3">Site #{m.site.id}<span className="block text-xs text-ink/60">{m.site.district} · {humanize(m.site.status)}</span></td>
                    <td className="px-3 py-3">{humanize(m.mineralName)}</td>
                    <td className="px-3 py-3">{fmtGrams(m.extracted)}</td>
                    <td className="px-3 py-3">{fmtGrams(m.lotted)}</td>
                    <td className="px-3 py-3">{fmtGrams((BigInt(m.extracted) - BigInt(m.lotted)).toString())}</td>
                    <td className="px-3 py-3">{m.ceiling ? <StatusBadge tone={over ? "danger" : "success"}>{fmtGrams(m.ceiling)}</StatusBadge> : <span className="text-ink/50">None</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="h-5" />
    </Card>
  );
}
