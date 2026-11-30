"use client";

import { useState } from "react";
import { IconCheck, IconUserPlus, IconUsers } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Field, Initials, Modal, PageHeader, PrimaryButton, RowMenu, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { confirmAction } from "@/components/ui/Confirm";
import { CRUMB, TH, permHint, useCan } from "@/components/warehouse/common";
import { useStore } from "@/lib/store";
import { PERMISSIONS, addStaff, attempt, setStaff, type StaffRole } from "@/lib/warehouse";

const ROLES: StaffRole[] = ["Gate officer", "Storekeeper", "Supervisor", "Manager"];

export default function TeamPage() {
  const s = useStore((x) => x);
  const canTeam = useCan("team");
  const [open, setOpen] = useState(false);
  const staff = s.whStaff.filter((m) => m.active);
  const act = (fn: () => void, ok: string) => { const e = attempt(fn); if (e) toast(e, "error"); else toast(ok); };
  return (
    <>
      <PageHeader crumb={CRUMB} title="Team" subtitle="Who works here and what each role may do. Every action is signed by the person's wallet."
        actions={<PrimaryButton icon={IconUserPlus} disabled={!canTeam} title={!canTeam ? permHint("team") : undefined} onClick={() => setOpen(true)}>Add staff</PrimaryButton>} />
      <Card className="px-2 pt-5 pb-3">
        <div className="px-3"><CardTitle icon={IconUsers}>Staff ({staff.length})</CardTitle></div>
        <table className="mt-3 w-full text-left text-sm">
          <TH cols={["Name", "Role", "Wallet", "Phone", "Since", ""]} />
          <tbody>
            {staff.map((m) => (
              <tr key={m.id} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3"><span className="flex items-center gap-3"><Initials name={m.name} />{m.name}{m.id === s.whMe && <span className="text-xs text-ink/55">(you)</span>}</span></td>
                <td className="px-3">{m.role}</td>
                <td className="px-3 font-mono text-xs">{m.wallet}</td>
                <td className="px-3">{m.phone}</td>
                <td className="px-3">{m.added}</td>
                <td className="px-3 text-right">
                  {canTeam && (
                    <RowMenu items={[
                      ...ROLES.filter((r) => r !== m.role).map((r) => ({ label: `Make ${r}`, onClick: () => act(() => setStaff(m.id, { role: r }), `${m.name} is now ${r}`) })),
                      { label: "Remove", danger: true, onClick: async () => { if (await confirmAction({ title: `Remove ${m.name}?`, message: "Their wallet can no longer act for this warehouse.", confirmLabel: "Remove", tone: "danger" })) act(() => setStaff(m.id, { active: false }), `${m.name} removed`); } },
                    ]} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="px-2 pt-5 pb-3">
        <div className="px-3"><CardTitle>What each role may do</CardTitle></div>
        <table className="mt-3 w-full text-left text-sm">
          <TH cols={["Action", ...ROLES]} />
          <tbody>
            {Object.values(PERMISSIONS).map((p) => (
              <tr key={p.label} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3">{p.label}</td>
                {ROLES.map((r) => <td key={r} className="px-3">{p.roles.includes(r) ? <IconCheck className="size-5 text-[#1F5B3A]" /> : <span className="text-ink/30">—</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {open && (
        <Modal title="Add staff" subtitle="They sign in with this wallet." onClose={() => setOpen(false)} footer={<><CancelButton onClick={() => setOpen(false)} /><SubmitButton form="staff">Add</SubmitButton></>}>
          <form id="staff" className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { const v = formValues(e); const err = attempt(() => addStaff({ name: v.name, role: v.role as StaffRole, wallet: v.wallet, phone: v.phone })); if (err) return toast(err, "error"); toast(`${v.name} added`); setOpen(false); }}>
            <Field label="Full name"><input name="name" required className={inputClass} /></Field>
            <Field label="Role"><Select name="role" defaultValue="Storekeeper">{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Wallet address" className="sm:col-span-2"><input name="wallet" required placeholder="0x…" className={`${inputClass} font-mono`} /></Field>
            <Field label="Phone" className="sm:col-span-2"><input name="phone" required className={inputClass} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
