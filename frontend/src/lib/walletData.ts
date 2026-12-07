// Wallet sign-in and the owner's payroll wallet. Types and initial (empty) state only
// (no store import) so the main seed can include it; actions in ./wallet.ts.
//
// MVP rule: there are no login sessions. Whoever connects a wallet is
// identified by its address, and every action is attributed to it. The
// backend will verify the address (signed message) and hold the roles;
// until then this is simulated in the browser.

export type PortalRole = "Buyer" | "Consumer" | "Miner" | "Trader" | "Transporter" | "Warehouse" | "Processor" | "Refinery" | "Exporter" | "Insurer" | "Compliance";
export type RoleRequestStatus = "Pending" | "Approved" | "Rejected";
export type RoleRequest = { address: string; role: PortalRole; org: string; email: string; status: RoleRequestStatus; requested: string; docs: string[];
  /** Uploaded supporting documents (file name and size; the backend will store the files). */
  files?: { doc: string; name: string; size: number }[];
  /** Set once the approved wallet has been sent into its portal. */
  welcomed?: boolean;
  /** What the applicant filled in on the registration form. */
  details?: RegistrationDetails;
};

export type RegistrationDetails = {
  orgType: string;
  regNo: string;
  country: string;
  city: string;
  address: string;
  contactName: string;
  contactTitle: string;
  phone: string;
  licenceNo?: string;
  licenceExpiry?: string;
};

export type Funding = { id: string; amount: number; date: string; tx: string; source: "Wallet" | "Mobile banking" };
export type PayrollWallet = {
  /** RWF held for salaries (a RWF-pegged stablecoin on-chain; simulated). */
  balance: number;
  auto: boolean;
  /** Day of the month salaries go out automatically. */
  payDay: number;
  fundings: Funding[];
};

export const walletSeed = {
  /** Address of the connected wallet, or "" when none is connected. */
  walletAddress: "" as string,
  walletProvider: "" as string,
  roleRequests: [] as RoleRequest[],
  payrollWallet: { balance: 0, auto: false, payDay: 28, fundings: [] } as PayrollWallet,
};

/** Deterministic demo payout address for a worker (replaced by their real wallet). */
export const workerWallet = (workerId: string) => {
  let h = 0;
  for (const c of workerId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `0x${h.toString(16).padStart(8, "0")}${"a1b2c3d4e5f6".repeat(3)}`.slice(0, 42);
};
/** Short wallet address as wallets show it, e.g. "0x0d…5d38". */
export const short = (a: string) => (a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "");
