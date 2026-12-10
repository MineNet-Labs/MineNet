"use client";

import { CRUMB } from "@/components/regulator/common";
import { ActionsPage } from "@/components/chain/ActionsPage";
import { LicenceTable } from "@/components/chain/LicenceTable";
import { REGULATOR_CORRECTIONS, REGULATOR_LICENCES, REGULATOR_PARTICIPANTS } from "@/components/chain/actionCatalog";

export default function RegulatorActionsPage() {
  return (
    <ActionsPage
      crumb={CRUMB}
      title="Licences & enforcement"
      subtitle="Renew, suspend, reinstate or revoke licences; suspend companies and wallets; correct lot weights, passport events, site locations and extraction. Each action is signed on Base Sepolia."
      groups={[
        { title: "Licences", hint: "LicenceRegistry. Your institution acts on the licences it issued.", actions: REGULATOR_LICENCES },
        { title: "Companies and wallets", hint: "MineNetRegistry. Roles and companies your institution licenses.", actions: REGULATOR_PARTICIPANTS },
        { title: "Corrections and assignments", hint: "Lot passports, sites and inspection assignments.", actions: REGULATOR_CORRECTIONS },
      ]}
    >
      <LicenceTable />
    </ActionsPage>
  );
}
