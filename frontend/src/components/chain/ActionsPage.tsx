"use client";

import { PageHeader } from "@/components/ui";
import { ChainGate } from "./ChainUI";
import { ActionList, type ContractAction } from "./ContractActions";

type Crumb = Parameters<typeof PageHeader>[0]["crumb"];

/** A portal's page of further on-chain actions, grouped. Every action signs its contract function. */
export function ActionsPage({ crumb, title = "On-chain actions", subtitle, groups, children }: { crumb?: Crumb; title?: string; subtitle: string; groups: { title: string; hint?: string; actions: ContractAction[] }[]; children?: React.ReactNode }) {
  return (
    <>
      <PageHeader crumb={crumb} title={title} subtitle={subtitle} />
      <ChainGate what="sign on-chain actions">
        <div className="grid gap-5">
          {children}
          {groups.map((g) => <ActionList key={g.title} title={g.title} hint={g.hint} actions={g.actions} />)}
        </div>
      </ChainGate>
    </>
  );
}
