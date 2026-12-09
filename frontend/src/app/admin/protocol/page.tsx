"use client";

import { CRUMB } from "@/components/admin/common";
import { ActionsPage } from "@/components/chain/ActionsPage";
import { ADMIN_EMERGENCY, ADMIN_PARAMETERS, ORACLE_ACTIONS } from "@/components/chain/actionCatalog";

export default function AdminProtocolPage() {
  return (
    <ActionsPage
      crumb={CRUMB}
      title="Protocol parameters"
      subtitle="Emergency stops and the rules the contracts enforce: fees, dispute window, required certificates, weight tolerances, safety and validation policy, currencies and price feeds. Only the protocol admin (or an oracle, for rates) can sign these."
      groups={[
        { title: "Emergency stop", hint: "Pause halts every state change in that contract until unpaused.", actions: ADMIN_EMERGENCY },
        { title: "Rules and parameters", actions: ADMIN_PARAMETERS },
        { title: "Oracles", actions: ORACLE_ACTIONS },
      ]}
    />
  );
}
