"use client";

import { useState } from "react";
import { Card, Empty, StatusBadge } from "@/components/ui";
import { TH } from "@/components/widgets";
import { fmtDateTime, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type Licence = { id: string; organization: { id: string }; licenceTypeName: string; status: string; validFrom: string; validUntil: string };

/** Every licence on record, so its number can be used in the licence actions. */
export function LicenceTable() {
  const { data, isLoading } = useSubgraph<{ licences: Licence[] }>(["licence-table"], `{ licences(first: 300, orderBy: issuedAt, orderDirection: desc) { id organization { id } licenceTypeName status validFrom validUntil } }`, {}, { refetchMs: 30_000 });
  const rows = data?.licences ?? [];
  const [now] = useState(() => Date.now());
  return (
    <Card className="pt-5">
      <h2 className="px-5 text-lg font-semibold">Licences on record</h2>
      {isLoading ? <p className="px-5 py-6 text-sm text-ink/60">Reading licences…</p> : rows.length === 0 ? <div className="px-5 pb-5"><Empty>No licence issued yet.</Empty></div> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <TH cols={["Licence #", "Company", "Type", "Status", "Valid until"]} />
            <tbody>
              {rows.map((l) => {
                const lapsed = Number(l.validUntil) * 1000 < now;
                return (
                  <tr key={l.id} className="border-t border-gray-100">
                    <td className="px-3 py-3 font-medium">#{l.id}</td>
                    <td className="px-3 py-3 font-mono text-xs">{shortHex(l.organization.id)}</td>
                    <td className="px-3 py-3">{humanize(l.licenceTypeName)}</td>
                    <td className="px-3 py-3"><StatusBadge tone={l.status === "VALID" && !lapsed ? "success" : l.status === "SUSPENDED" ? "pending" : "danger"}>{lapsed && l.status === "VALID" ? "Expired" : humanize(l.status)}</StatusBadge></td>
                    <td className="px-3 py-3 text-sm text-ink/70">{fmtDateTime(l.validUntil)}</td>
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
