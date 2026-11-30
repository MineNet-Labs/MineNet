"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconCheck, IconFileText, IconListCheck, IconRoute, IconX } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, StatusBadge } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { Pri, verTone } from "@/components/compliance/common";
import { DecisionModal } from "@/components/compliance/forms";
import { useStore } from "@/lib/store";
import { setVerification } from "@/lib/compliance";
import { Split } from "@/components/Split";

export function VerificationDetail() {
  const { id } = useParams<{ id: string }>();
  const v = useStore((s) => s.verifications.find((x) => x.id === id));
  const [decide, setDecide] = useState<null | boolean>(null);
  if (!v) return <NotFound what="Record" id={id} back="/compliance/verification" backLabel="Verification" />;
  const open = v.status === "Pending" || v.status === "In Review";
  const allChecked = v.checks.every((c) => c.ok !== undefined);
  const anyFailed = v.checks.some((c) => c.ok === false);
  const tick = (i: number, ok: boolean) => setVerification(v, { status: "In Review", checks: v.checks.map((c, j) => (j === i ? { ...c, ok } : c)) });

  return (
    <>
      <DetailHeader
        back="/compliance/verification"
        backLabel="Verification"
        title={v.id}
        badge={<StatusBadge tone={verTone[v.status]}>{v.status}</StatusBadge>}
        subtitle={`${v.type} for ${v.ref} · submitted by ${v.submittedBy} on ${v.submitted}`}
        actions={
          open && (
            <>
              <button onClick={() => setDecide(false)} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] text-danger hover:bg-page"><IconX className="size-5" /> Reject</button>
              <PrimaryButton icon={IconCheck} disabled={!allChecked || anyFailed} title={!allChecked ? "Complete every check first" : anyFailed ? "A check failed: reject instead" : undefined} className="disabled:opacity-50" onClick={() => setDecide(true)}>Approve</PrimaryButton>
            </>
          )
        }
      />
      {open && !allChecked && <p className="pl-2 text-sm text-accent">Mark every check before approving.</p>}

      <Split cols="xl:grid-cols-[1fr_380px]">
        <Card className="p-5">
          <CardTitle icon={IconListCheck} iconClass="text-accent">Checks</CardTitle>
          <ul className="mt-4 space-y-2">
            {v.checks.map((c, i) => (
              <li key={c.label} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-page px-4 py-3 text-sm">
                <span className="flex items-center gap-3">
                  <span className={`grid size-6 place-items-center rounded-full ${c.ok === true ? "bg-[#1F5B3A] text-white" : c.ok === false ? "bg-danger text-white" : "border border-gray-300 bg-white"}`}>{c.ok === true ? <IconCheck className="size-4" /> : c.ok === false ? <IconX className="size-4" /> : null}</span>
                  {c.label}
                </span>
                {open && (
                  <span className="flex gap-2">
                    <button onClick={() => tick(i, true)} className={`rounded-full border px-3 py-1 text-xs ${c.ok === true ? "border-[#1F5B3A] bg-primary-soft font-medium text-[#1F5B3A]" : "border-gray-200 hover:bg-white"}`}>Matches</button>
                    <button onClick={() => tick(i, false)} className={`rounded-full border px-3 py-1 text-xs ${c.ok === false ? "border-danger bg-danger-soft font-medium text-danger" : "border-gray-200 hover:bg-white"}`}>Doesn&apos;t match</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {v.note && <p className="mt-4 rounded-2xl bg-page p-4 text-sm"><b className="block font-medium">Decision note</b>{v.note}</p>}
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconFileText} iconClass="text-accent">Record</CardTitle>
          <div className="mt-4"><Facts cols={2} items={[["Type", v.type], ["Related", v.ref], ["Submitted by", v.submittedBy], ["Submitted", v.submitted], ["Priority", <Pri key="p" p={v.priority} />], ["Decided", v.decided ?? "—"]]} /></div>
          <Link href={`/compliance/audit?lot=${v.ref}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"><IconRoute className="size-4" /> Audit trail for {v.ref}</Link>
        </Card>
      </Split>

      {decide !== null && <DecisionModal record={v} approve={decide} onClose={() => setDecide(null)} />}
    </>
  );
}
