"use client";

import Link from "next/link";
import { IconInfoCircle, IconLock } from "@tabler/icons-react";
import { Card, PageHeader, StatusBadge, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { confirmAction } from "@/components/ui/Confirm";
import { CRUMB, useAdmin } from "@/components/admin/common";
import { REGULATOR_ORGS, ROLES, ROLE_INFO, ROLE_PAGES, orgName, setRoleAuthority, setRoleEnabled, type ProtocolRole, type RegOrgId } from "@/lib/admin";

/**
 * Every participant role in the protocol: what it is, what it may do, which
 * regulator institution licenses it (setRoleAuthority) and whether it is
 * enabled (setParticipantRole). The admin sets the rules; regulators license.
 */
export default function RolesPage() {
  const { roles, participants, active } = useAdmin();
  const config = (r: ProtocolRole) => roles.find((c) => c.role === r)!;
  const holders = (r: ProtocolRole) => (r === "REGULATOR" ? active.length : participants.filter((p) => p.role === r).length);

  const changeAuthority = async (role: ProtocolRole, value: string) => {
    const next = (value || null) as RegOrgId | null;
    const ok = await confirmAction({
      title: `Change who licenses ${ROLE_INFO[role].label}?`,
      message: next
        ? `${next} (${orgName(next)}) regulators will register and approve ${ROLE_INFO[role].label.toLowerCase()} companies. Existing holders keep their role.`
        : `Only the admin will be able to onboard ${ROLE_INFO[role].label.toLowerCase()} accounts. Existing holders keep their role.`,
      confirmLabel: "Change authority",
    });
    if (!ok) return;
    const res = setRoleAuthority(role, next);
    toast(res.ok ? `${ROLE_INFO[role].label} is now licensed by ${next ?? "the admin"}` : res.error ?? "Could not change", res.ok ? "success" : "error");
  };

  const toggle = async (role: ProtocolRole, enabled: boolean) => {
    if (!enabled) {
      const ok = await confirmAction({
        title: `Retire the ${ROLE_INFO[role].label} role?`,
        message: `${holders(role)} account(s) holding it lose every action at once (${ROLE_INFO[role].actions.join(", ")}). It can no longer be granted.`,
        confirmLabel: "Retire role",
        tone: "danger",
      });
      if (!ok) return;
    }
    const res = setRoleEnabled(role, enabled);
    toast(res.ok ? `${ROLE_INFO[role].label} ${enabled ? "enabled" : "retired"}` : res.error ?? "Could not change", res.ok ? "success" : "error");
  };

  return (
    <>
      <PageHeader crumb={CRUMB} title="Roles & Authorities" subtitle="Every participant role in MineNet. You choose which regulator institution licenses each role; that institution's regulators then register companies and approve requests." />

      <p className="flex gap-3 rounded-2xl border border-gray-100 bg-white p-4 text-sm text-ink/70">
        <IconInfoCircle className="size-5 shrink-0 text-[#1F5B3A]" />
        <span>
          The admin assigns roles only to <b className="font-semibold text-ink">regulators</b> (on the <Link href="/admin/regulators" className="font-medium text-[#1F5B3A] hover:underline">Regulators</Link> page). Miners, buyers, transporters and the other roles are licensed by the institution set below, never by the admin. Roles set to <i>Admin only</i> have no licensing institution yet.
        </span>
      </p>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-head text-left text-ink/60">
              <tr>
                {["Role", "Permitted actions", "Licensed by", "Holders", "Status"].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {ROLES.map((role) => {
                const c = config(role);
                const info = ROLE_INFO[role];
                const locked = role === "REGULATOR";
                return (
                  <tr key={role} className={c.enabled ? "" : "bg-page/60 text-ink/50"}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{info.label}</p>
                      <p className="text-xs text-ink/55">{info.is}</p>
                      <p className="font-mono text-[10px] text-ink/40">{role}_ROLE</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="flex max-w-[260px] flex-wrap gap-1">
                        {info.actions.map((a) => <span key={a} className="rounded-md bg-page px-1.5 py-0.5 font-mono text-[10.5px] text-ink/65">{a}</span>)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {locked ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/70"><IconLock className="size-4" /> Admin only · not delegable</span>
                      ) : (
                        <div className="w-full max-w-[250px]">
                          <Select
                            size="sm"
                            value={c.authority ?? ""}
                            disabled={!c.enabled}
                            onChange={(e) => void changeAuthority(role, e.target.value)}
                            aria-label={`Licensing authority for ${info.label}`}
                          >
                            <option value="">Admin only</option>
                            {REGULATOR_ORGS.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.name}</option>)}
                          </Select>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Link href={locked ? "/admin/regulators" : `/admin/participants/${ROLE_PAGES.find((r) => r.role === role)?.slug ?? "miners"}`} className="font-semibold text-[#1F5B3A] hover:underline">{holders(role)}</Link>
                    </td>
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-3">
                        <StatusBadge tone={c.enabled ? "success" : "neutral"}>{c.enabled ? "Enabled" : "Retired"}</StatusBadge>
                        {!locked && (
                          <button
                            role="switch"
                            aria-checked={c.enabled}
                            aria-label={`${c.enabled ? "Retire" : "Enable"} ${info.label}`}
                            onClick={() => void toggle(role, !c.enabled)}
                            className={`relative h-6 w-11 shrink-0 rounded-full transition ${c.enabled ? "bg-[#1F5B3A]" : "bg-gray-300"}`}
                          >
                            <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${c.enabled ? "left-[22px]" : "left-0.5"}`} />
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
