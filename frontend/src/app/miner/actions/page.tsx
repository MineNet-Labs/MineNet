"use client";

import { ActionsPage } from "@/components/chain/ActionsPage";
import { COMPANY_ACTIONS, HR_PAYROLL_ACTIONS, HR_STAFF_ACTIONS, SUPPLY_AGREEMENT_ACTIONS, WORKER_ACTIONS } from "@/components/chain/actionCatalog";

export default function MinerActionsPage() {
  return (
    <ActionsPage
      subtitle="Company actions without their own screen: extra roles, payout wallet, site closure, lot grade and splits, listings, supply-agreement disputes, payroll rosters and holidays, and workers' payment receipts."
      groups={[
        { title: "Company and lots", actions: COMPANY_ACTIONS },
        { title: "Supply agreements", hint: "Adjustments, flagged deliveries and disputes (B2B).", actions: SUPPLY_AGREEMENT_ACTIONS },
        { title: "Staff roles", hint: "HR: company roles, permissions and site moves (WorkforceManager).", actions: HR_STAFF_ACTIONS },
        { title: "Payroll", hint: "HR: overtime, personal rosters and public holidays (PayrollEngine).", actions: HR_PAYROLL_ACTIONS },
        { title: "For workers", hint: "Signed from the worker's own wallet.", actions: WORKER_ACTIONS },
      ]}
    />
  );
}
