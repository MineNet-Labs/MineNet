"use client";

import { Facts } from "@/components/DetailShell";
import { StatusBadge, toast } from "@/components/ui";
import { useRouter } from "next/navigation";
import { DocPage, FileChip } from "@/components/inspector/ReviewDrawer";
import { ReviewFlow } from "@/components/inspector/ReviewFlow";
import { fmtKg, fmtNum } from "@/lib/data";
import { shortHash } from "@/lib/inspector";
import { EXPORT_DOCS, type ExportDecl } from "@/lib/supplyData";
import { clearExport, customsChecks, hasFail, placeHold, requestDocuments, valuationUsd, type Check, type CustomsCase, type Stage } from "@/lib/customs";
import { useStore } from "@/lib/store";
import { StageBadge, siteNameOf } from "./common";

const ICON = { ok: "✓", warn: "!", fail: "✕" } as const;
const CLS = { ok: "bg-success-soft text-[#1F6B3A]", warn: "bg-accent-soft text-accent", fail: "bg-danger-soft text-danger" } as const;

/** Auto-check results grouped like the contract checks them: documents, certificates, custody, tax. */
export function GroupedChecks({ checks }: { checks: Check[] }) {
  const groups = ["Documents", "Certificates", "Chain of custody", "Tax & royalty"] as const;
  const fails = checks.filter((c) => c.state === "fail").length;
  return (
    <div>
      <p className="flex items-center justify-between text-sm font-semibold">
        Auto-check
        <span className={`text-xs font-medium ${fails ? "text-danger" : "text-[#1F6B3A]"}`}>{fails ? `${fails} blocking` : "Ready to clear"}</span>
      </p>
      <div className="mt-3 space-y-4">
        {groups.map((g) => {
          const rows = checks.filter((c) => c.group === g);
          if (!rows.length) return null;
          return (
            <div key={g}>
              <p className="text-[11px] font-semibold tracking-wider text-ink/50 uppercase">{g}</p>
              <ul className="mt-2 space-y-2">
                {rows.map((c) => (
                  <li key={c.label} className="flex gap-3 text-sm">
                    <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${CLS[c.state]}`}>{ICON[c.state]}</span>
                    <span className="min-w-0"><b className="block font-medium">{c.label}</b><span className="text-ink/65">{c.note}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Full-page, stepped review of an export consignment. */
export function ConsignmentReview({ d, c, stage }: { d: ExportDecl; c: CustomsCase; stage: Stage }) {
  const state = useStore((s) => s);
  const router = useRouter();
  const back = "/customs/consignments";
  const onClose = () => router.push(back);
  const checks = customsChecks(state, d, c);
  const open = stage === "New" || stage === "Under review" || stage === "On hold" || stage === "Physical inspection";
  const val = valuationUsd(d);

  return (
    <ReviewFlow
      title={`${d.id} · ${d.mineral}`}
      subtitle={`${d.lotId} · ${fmtKg(d.qtyKg)} to ${d.buyer}, ${d.destination} · exit at ${c.exitPoint}`}
      badge={<StageBadge stage={stage} />}
      back={{ href: back, label: "Export consignments" }}
      pending={open}
      approveLabel="Approve Export Clearance"
      flagLabel="Hold for Physical Inspection"
      rejectLabel="Request Documents / Reject"
      approveHint="Documents, certificates, custody and tax all pass. Records ExportCleared and releases the cargo to the exit point."
      flagHint="Hold the cargo and open the containers before deciding."
      rejectHint="Return the file to the exporter with what is missing or wrong."
      reasons={["Certificate of origin mismatch", "ICGLR certificate expired", "Invoice value differs from contract", "Packing list incomplete"]}
      flagReasons={["Risk channel red (random selection)", "Weight variance at the weighbridge", "Seal damaged or tag missing", "Declared value below valuation"]}
      canApprove={!hasFail(checks)}
      blockedNote={`${checks.filter((x) => x.state === "fail").length} blocking check(s): the contract would refuse CustomsReleased. Hold the cargo or request documents.`}
      onApprove={() => {
        const r = clearExport(d.id);
        if (!r.ok) return toast(r.error ?? "Could not clear", "error");
        toast(`${d.id} cleared for export · ExportCleared anchoring`);
        onClose();
      }}
      onFlag={(reason) => (placeHold(d.id, "Physical inspection", reason), toast(`${d.id} held for physical inspection`, "info"), onClose())}
      onReject={(reason) => (requestDocuments(d.id, [], reason), toast(`${d.id} returned to the exporter`, "info"), onClose())}
      evidence={
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <DocPage title="Commercial invoice" issuer={d.buyer} number={`INV-${d.id.slice(-5)}`} lines={[["Exporter", state.org.name], ["Consignee", `${d.buyer}, ${d.destination}`], ["Goods", `${d.mineral} concentrate · ${fmtKg(d.qtyKg)}`], ["Value", `USD ${fmtNum(d.valueUsd)}`]]} stamp={false} />
          <DocPage title="Packing list" issuer={state.org.name} number={`PL-${d.id.slice(-5)}`} lines={[["Packages", `${c.bags} sealed bags / drums`], ["Gross weight", `${fmtNum(c.grossKg, 1)} kg`], ["Net weight", `${fmtNum(d.qtyKg, 1)} kg`], ["Tags", c.tags.length ? `${c.tags[0]} … ${c.tags.at(-1)}` : "—"]]} stamp={false} />
          {c.certs.map((x) => <DocPage key={x.kind} title={x.kind} issuer={x.issuer} number={x.number} expires={x.expires} lines={[["Lot", d.lotId], ["Issued", x.issued], ...(x.grade ? ([["Grade", `${x.grade}%`]] as [string, string][]) : [])]} />)}
          <div className="flex flex-wrap gap-2 lg:col-span-2">{EXPORT_DOCS.filter((k) => d.docs[k]).map((k) => <FileChip key={k} name={`${k}: ${d.docs[k]}`} />)}</div>
        </div>
      }
    >
      <Facts
        cols={2}
        items={[
          ["Exporter", state.org.name],
          ["Buyer / smelter", d.buyer],
          ["Destination", d.destination],
          ["Origin", siteNameOf(state.sites, c.siteId)],
          ["RRA declaration", c.rra.declNo],
          ["Declared value", <>USD {fmtNum(d.valueUsd)} <span className="text-xs text-ink/55">· valuation {fmtNum(val)}</span></>],
        ]}
      />
      {c.requested && stage === "Documents requested" && <p className="rounded-2xl bg-page px-4 py-3 text-sm">Requested: {c.requested.note}</p>}
      {c.hold && <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/80">{c.hold.kind}: {c.hold.reason}{c.hold.result ? ` · result: ${c.hold.result.passed ? "passed" : "failed"} (${c.hold.result.note})` : ""}</p>}
      {c.release && <p className="text-sm">Released <StatusBadge tone="success" dot={false}>{shortHash(c.release.txHash)}</StatusBadge></p>}
      <GroupedChecks checks={checks} />
    </ReviewFlow>
  );
}
