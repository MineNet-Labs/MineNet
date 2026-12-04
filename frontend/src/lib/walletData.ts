// Wallet sign-in and the owner's payroll wallet. Types and sample data only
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
  /** Wallets that chose to look around with the sample data instead of the empty first-run dashboard. */
  demoOptIn: [] as string[],
  roleRequests: [
    { address: "0x7a3f9c21d4b8e6a05c1f2b9e8d7c6a5b4e3f2a10", role: "Miner", org: "Uwimana Mining Cooperative", email: "jean@uwimana-coop.rw", status: "Approved", requested: "Mar 14, 2025", docs: ["Mining licence", "RDB registration"] },
  ] as RoleRequest[],
  payrollWallet: {
    balance: 650000,
    auto: true,
    payDay: 28,
    fundings: [{ id: "FND-0001", amount: 650000, date: "Aug 20, 2025", tx: "0x9b1e…44c2", source: "Wallet" }],
  } as PayrollWallet,
};

/** Deterministic demo payout address for a worker (replaced by their real wallet). */
export const workerWallet = (workerId: string) => {
  let h = 0;
  for (const c of workerId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `0x${h.toString(16).padStart(8, "0")}${"a1b2c3d4e5f6".repeat(3)}`.slice(0, 42);
};
/** Short wallet address as wallets show it, e.g. "0x0d…5d38". */
export const short = (a: string) => (a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "");
