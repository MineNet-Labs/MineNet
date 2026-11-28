"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconClipboardCheck, IconDownload, IconMapPin, IconPlayerPlay, IconShieldCheck } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, StatusBadge, toast } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { Pri, inspTone } from "@/components/compliance/common";
import { CompleteInspectionModal } from "@/components/compliance/forms";
import { downloadFile } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { facilityName, setInspection } from "@/lib/compliance";
import { Split } from "@/components/Split";

const CHECKLIST: Record<string, string[]> = {
  "Site Audit": ["Mining licence valid and displayed", "Production register up to date", "Worker register and PPE", "Tagging of lots at the pit"],
  "Document Review": ["Waybills match packing lists", "Certificates signed by the issuer", "No missing pages or dates"],
  "Compliance Audit": ["Origin declarations for every lot", "Royalties paid", "Previous findings closed"],
  Environmental: ["Water discharge within limits", "Tailings storage stable", "Rehabilitation plan followed"],
  "Security Check": ["Seals and locks intact", "Access log kept", "CCTV working"],
  "Process Audit": ["Batch records complete", "Assay results recorded", "Mass balance within 2%"],
  "Trade Compliance": ["Export declarations complete", "Buyer due diligence on file", "ICGLR certificate attached"],
  "Facility Audit": ["Storage capacity respected", "Fire and safety equipment", "Stock matches the register"],
};

export function InspectionDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const i = s.coInspections.find((x) => x.id === id);
  const [recording, setRecording] = useState(false);
  if (!i) return <NotFound what="Inspection" id={id} back="/compliance/inspections" backLabel="Inspection Queue" />;
  const f = s.facilities.find((x) => x.id === i.facilityId);
  const pdf = () =>
    downloadFile(`${i.id}-report.txt`, [`INSPECTION REPORT ${i.id}`, "", `Type: ${i.type}`, `Facility: ${facilityName(s, i.facilityId)} (${f?.location ?? ""})`, `Operator: ${f?.operator ?? "—"} · licence ${f?.licence ?? "—"}`, `Inspector: ${i.inspector}`, `Date: ${i.completed ?? i.due} ${i.time}`, `Result: ${i.result ?? "Not recorded"}`, "", "CHECKLIST", ...(CHECKLIST[i.type] ?? []).map((c) => `  [${i.result === "Pass" ? "x" : " "}] ${c}`), "", "FINDINGS", `  ${i.findings ?? "—"}`].join("\n"));

  return (
    <>
      <DetailHeader
        back="/compliance/inspections"
        backLabel="Inspection Queue"
        title={i.id}
        badge={<StatusBadge tone={inspTone[i.status]}>{i.status}</StatusBadge>}
        subtitle={`${i.type} · ${facilityName(s, i.facilityId)}`}
        actions={
          <>
            {i.status === "Completed" ? (
              <button onClick={() => (pdf(), toast("Inspection report downloaded"))} className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page"><IconDownload className="size-5" /> Download report</button>
            ) : (
              <>
                {i.status !== "In Progress" && <button onClick={() => (setInspection(i, { status: "In Progress" }, `Inspection ${i.id} started`), toast(`${i.id} started`))} className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page"><IconPlayerPlay className="size-5" /> Start inspection</button>}
                <PrimaryButton icon={IconShieldCheck} onClick={() => setRecording(true)}>Record result</PrimaryButton>
              </>
            )}
          </>
        }
      />

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconClipboardCheck} iconClass="text-accent">Inspection</CardTitle>
            <div className="mt-4">
              <Facts items={[["Type", i.type], ["Due", `${i.due} · ${i.time}`], ["Priority", <Pri key="p" p={i.priority} />], ["Inspector", i.inspector], ["Result", i.result ? <StatusBadge key="r" tone={i.result === "Pass" ? "success" : "danger"}>{i.result}</StatusBadge> : "—"], ["Completed", i.completed ?? "—"]]} />
            </div>
            {i.findings && <p className="mt-4 rounded-2xl bg-page p-4 text-sm"><b className="block font-medium">Findings</b>{i.findings}</p>}
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconShieldCheck} iconClass="text-[#1F5B3A]">Checklist</CardTitle>
            <ul className="mt-4 space-y-2 text-sm">
              {(CHECKLIST[i.type] ?? []).map((c) => (
                <li key={c} className="flex items-center gap-3 rounded-xl bg-page px-3 py-2.5">
                  <span className={`size-4 rounded border ${i.result === "Pass" ? "border-[#1F5B3A] bg-[#1F5B3A]" : "border-gray-300 bg-white"}`} />
                  {c}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card className="p-5">
          <CardTitle icon={IconMapPin} iconClass="text-accent">Facility</CardTitle>
          {f ? (
            <div className="mt-4 space-y-3 text-sm">
              <p className="text-base font-medium">{f.name}</p>
              <Facts cols={2} items={[["Type", f.type], ["Location", f.location], ["Operator", f.operator], ["Licence", f.licence], ["Last audit", f.lastAudit], ["Status", f.status]]} />
              <Link href={`/compliance/sites/${f.id}`} className="inline-block font-medium text-accent hover:underline">Open facility →</Link>
            </div>
          ) : (
            <p className="mt-4 text-sm text-ink/60">Facility not found.</p>
          )}
        </Card>
      </Split>

      {recording && <CompleteInspectionModal inspection={i} onClose={() => setRecording(false)} />}
    </>
  );
}
