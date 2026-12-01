"use client";

import Link from "next/link";
import { useState } from "react";
import { IconInbox, IconUserCheck } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, StatusBadge, toast } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { UNDERGROUND, coverOf, coverRequests, decideCover, workerPremium } from "@/lib/cover";
import { useInsurer } from "@/components/insurer/common";
import { DeclineModal, QuoteModal } from "@/components/insurer/forms";
import { fmtKg, fmtNum, type Policy } from "@/lib/data";
import { lotCustody } from "@/lib/domain";
import { siteName } from "@/lib/store";

export default function CoverRequestsPage() {
  const { state, policies } = useInsurer();
  const [quoting, setQuoting] = useState<Policy | null>(null);
  const [declining, setDeclining] = useState<Policy | null>(null);
  const requests = policies.filter((p) => p.status === "Requested");
  const workers = coverRequests(state, state.insurerSessionId);

  return (
    <>
      <PageHeader title="Cover Requests" subtitle="Newly onboarded workers waiting for group cover, and miners asking you to cover a lot in storage or transit." />

      <Card className="pt-5">
        <div className="px-5">
          <CardTitle
            icon={IconUserCheck}
            iconClass="text-[#1F5B3A]"
            action={
              workers.length > 1 && (
                <button
                  onClick={async () => {
                    if (!(await confirmAction({ title: `Activate cover for ${workers.length} workers?`, message: "Each worker's QR badge is unlocked for underground entry and they join this month's premium bill.", confirmLabel: "Activate all" }))) return;
                    decideCover(workers.map((w) => w.id), true);
                    toast(`Cover active for ${workers.length} workers`);
                  }}
                  className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary"
                >
                  Activate all
                </button>
              )
            }
          >
            New workers waiting for cover
          </CardTitle>
          <p className="mt-1 text-sm text-ink/60">Sent automatically when HQ approves a hire. Until you activate cover, the worker&apos;s QR badge stays blocked for underground entry.</p>
        </div>
        <div className="mt-4 overflow-x-auto px-2 pb-4">
          {workers.length === 0 ? (
            <Empty>No workers waiting for cover.</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Worker", "Site", "Role", "Underground", "Premium / month", "Requested", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {workers.map((w) => (
                  <tr key={w.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium">{w.name}<span className="block text-xs font-normal text-ink/55">{w.id}</span></td>
                    <td className="px-3">{siteName(state, w.siteId)}</td>
                    <td className="px-3">{w.category}</td>
                    <td className="px-3">{UNDERGROUND.has(w.category) ? <StatusBadge tone="danger">Blocked until covered</StatusBadge> : "Surface role"}</td>
                    <td className="px-3 tabular-nums">RWF {fmtNum(workerPremium(w))}</td>
                    <td className="px-3">{coverOf(state, w).requested}</td>
                    <td className="px-3 text-right">
                      <span className="flex justify-end gap-3">
                        <button onClick={() => (decideCover([w.id], true), toast(`Cover active for ${w.name}; QR badge unlocked`))} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-medium text-white">Activate cover</button>
                        <button
                          onClick={async () => {
                            if (!(await confirmAction({ title: `Decline cover for ${w.name}?`, message: "HQ is told why; the worker stays blocked from underground work until cover is in place.", confirmLabel: "Decline", tone: "danger" }))) return;
                            decideCover([w.id], false, "Medical certificate missing");
                            toast(`Cover declined for ${w.name}`, "info");
                          }}
                          className="text-xs text-ink/60 underline"
                        >
                          Decline
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      <Card className="pt-5">
        <div className="px-5"><CardTitle icon={IconInbox} iconClass="text-accent">Lots waiting for a quote</CardTitle></div>
        <div className="mt-4 overflow-x-auto px-2 pb-4">
          {requests.length === 0 ? (
            <Empty>No cover requests waiting.</Empty>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Request", "Client", "Lot", "Cover", "Where it is", "Declared value", "Received", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {requests.map((p) => {
                  const l = state.lots.find((x) => x.id === p.lotId);
                  return (
                    <tr key={p.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium"><Link href={`/insurer/policies/${p.id}`} className="hover:underline">{p.id}</Link></td>
                      <td className="px-3">{state.org.name}</td>
                      <td className="px-3">{p.lotId}<span className="block text-xs text-ink/60">{l ? `${l.mineral} · ${fmtKg(l.quantityKg)} · ${l.grade}% · ${l.status}` : ""}</span></td>
                      <td className="px-3">{p.cover}</td>
                      <td className="px-3">{l ? lotCustody(state, l).place : "—"}<span className="block text-xs text-ink/60">{l ? siteName(state, l.siteId) : ""}</span></td>
                      <td className="px-3">{p.currency} {fmtNum(p.sumInsured)}</td>
                      <td className="px-3">{p.from}</td>
                      <td className="px-3 text-right">
                        <span className="flex justify-end gap-3">
                          <button onClick={() => setQuoting(p)} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-xs font-medium text-white">Send quote</button>
                          <button onClick={() => setDeclining(p)} className="text-xs text-ink/60 underline">Decline</button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
      {quoting && <QuoteModal policy={quoting} onClose={() => setQuoting(null)} />}
      {declining && <DeclineModal policy={declining} onClose={() => setDeclining(null)} />}
    </>
  );
}
