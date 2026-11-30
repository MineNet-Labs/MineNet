"use client";

import { useParams } from "next/navigation";
import { IconArrowBackUp, IconCircleCheck, IconFileText, IconFlame, IconLock, IconMessage, IconSend } from "@tabler/icons-react";
import { Card, CardTitle, Field, Initials, PrimaryButton, StatusBadge, formValues, inputClass, toast } from "@/components/ui";
import { withConfirm } from "@/components/ui/Confirm";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { Pri, RefLink, caseTone } from "@/components/compliance/common";
import { useStore } from "@/lib/store";
import { addCaseNote, setCase } from "@/lib/compliance";
import { Split } from "@/components/Split";

export function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const c = useStore((s) => s.cases.find((x) => x.id === id));
  if (!c) return <NotFound what="Case" id={id} back="/compliance/cases" backLabel="Compliance Cases" />;
  const closed = c.status === "Closed" || c.status === "Resolved";
  const btn = "inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page";

  return (
    <>
      <DetailHeader
        back="/compliance/cases"
        backLabel="Compliance Cases"
        title={c.id}
        badge={<StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge>}
        subtitle={c.issue}
        actions={
          closed ? (
            <button className={btn} onClick={withConfirm({ title: "Reopen case?", message: `${c.id} goes back to pending review.`, confirmLabel: "Reopen" }, () => (setCase(c, "Pending Review", "Case reopened"), toast(`${c.id} reopened`, "info")))}><IconArrowBackUp className="size-5" /> Reopen</button>
          ) : (
            <>
              {c.status !== "Escalated" && <button className={btn} onClick={withConfirm({ title: "Escalate case?", message: `${c.id} goes to management and stays on your alerts until resolved.`, confirmLabel: "Escalate", tone: "danger" }, () => (setCase(c, "Escalated", "Escalated to management"), toast(`${c.id} escalated`, "info")))}><IconFlame className="size-5" /> Escalate</button>}
              <button className={btn} onClick={withConfirm({ title: "Mark resolved?", message: "The corrective action is done. You can still close the case after checking the evidence.", confirmLabel: "Mark resolved" }, () => (setCase(c, "Resolved", "Corrective action completed"), toast(`${c.id} resolved`)))}><IconCircleCheck className="size-5" /> Resolve</button>
              <PrimaryButton icon={IconLock} onClick={withConfirm({ title: "Close case?", message: "Closing records your decision in the audit trail.", confirmLabel: "Close case" }, () => (setCase(c, "Closed", "Case closed after review"), toast(`${c.id} closed`)))}>Close case</PrimaryButton>
            </>
          )
        }
      />

      <Split cols="xl:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <CardTitle icon={IconMessage} iconClass="text-accent">Notes and evidence</CardTitle>
          <ul className="mt-4 space-y-3">
            {c.notes.map((n, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <Initials name={n.by} className="size-8 shrink-0 text-[10px]" />
                <span className="flex-1 rounded-2xl bg-page px-4 py-3"><b className="font-medium">{n.by}</b> <span className="text-xs text-ink/60">{n.date}</span><span className="mt-1 block">{n.text}</span></span>
              </li>
            ))}
            {c.notes.length === 0 && <li className="text-sm text-ink/60">No notes yet.</li>}
          </ul>
          {!closed && (
            <form
              className="mt-4 flex items-end gap-3"
              onSubmit={(e) => {
                const v = formValues(e);
                addCaseNote(c, v.note);
                (e.target as HTMLFormElement).reset();
                toast("Note added");
              }}
            >
              <Field label="Add a note" className="flex-1"><input name="note" required placeholder="What you found or asked for" className={inputClass} /></Field>
              <PrimaryButton icon={IconSend} type="submit">Add</PrimaryButton>
            </form>
          )}
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconFileText} iconClass="text-accent">Case</CardTitle>
          <div className="mt-4"><Facts cols={2} items={[["Record", <RefLink key="r" id={c.ref} />], ["Stage", c.stage], ["Responsible", c.responsible], ["Severity", <Pri key="s" p={c.severity} />], ["Opened", c.opened], ["Status", c.status]]} /></div>
        </Card>
      </Split>
    </>
  );
}
