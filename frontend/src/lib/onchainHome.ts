// Where a wallet lands after it connects: read its roles from the chain (via
// the subgraph) and open the interface for the most important one. Falls back
// to the role saved in this browser (the registration flow), then to /register.

import { getState } from "./store";
import { SUBGRAPH_URL, querySubgraph } from "./subgraph";
import { homeFor } from "./wallet";

/**
 * On-chain role (subgraph `roleNames`) → interface, most important first. A
 * wallet holding several roles lands on the first match. Roles with an
 * on-chain console go straight to it.
 */
export const ROLE_HOME: [role: string, href: string, label: string][] = [
  ["DEFAULT_ADMIN", "/admin/network", "Protocol admin"],
  ["REGULATOR", "/regulator/onchain", "Regulator"],
  ["MINER", "/miner/onchain", "Miner"],
  ["INSPECTOR", "/inspector/onchain", "Inspector"],
  ["TRANSPORTER", "/transporter/onchain", "Transporter"],
  ["BUYER", "/trade/onchain", "Buyer"],
  ["REFINERY", "/trade/onchain", "Refinery"],
  ["PROCESSOR", "/supply", "Processor"],
  ["WAREHOUSE", "/warehouse", "Warehouse"],
  ["CUSTOMS", "/customs", "Customs"],
  ["INSURER", "/insurer", "Insurer"],
  ["AUDITOR", "/compliance", "Auditor"],
];

type Lookup = {
  account: { roleNames: string[] } | null;
  workers: { id: string }[];
  inspectors: { id: string; enrolled: boolean }[];
};
const QUERY = `query($id: ID!, $w: Bytes!) {
  account(id: $id) { roleNames }
  workers(where: { wallet: $w, active: true }, first: 1) { id }
  inspectors(where: { id: $w }) { id enrolled }
}`;

/** The interface for a wallet from its on-chain roles, or null if it has none (or the subgraph is unreachable). */
export async function onchainHome(address: string): Promise<{ href: string; label: string } | null> {
  if (!SUBGRAPH_URL || !address) return null;
  const a = address.toLowerCase();
  try {
    const r = await querySubgraph<Lookup>(QUERY, { id: a, w: a });
    const roles = r.account?.roleNames ?? [];
    for (const [role, href, label] of ROLE_HOME) if (roles.includes(role)) return { href, label };
    // On a roster without the INSPECTOR role (e.g. a regulator\x27s officer is covered above).
    if (r.inspectors.some((i) => i.enrolled)) return { href: "/inspector/onchain", label: "Inspector" };
    // Company staff (site manager / site inspector seats) have no registry role of their own.
    if (r.workers.length) return { href: "/miner/onchain", label: "Site staff" };
    return null;
  } catch {
    return null;
  }
}

/** Where to send a wallet that just connected: its on-chain interface, else the browser-saved role, else /register. */
export async function resolveHome(address?: string) {
  const wallet = address ?? getState().walletAddress;
  const onchain = wallet ? await onchainHome(wallet) : null;
  return onchain ?? { href: homeFor(getState()), label: null };
}
