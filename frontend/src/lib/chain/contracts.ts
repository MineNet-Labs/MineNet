// MineNet contracts on Base Sepolia: addresses, ABIs, and the bytes32 ids the
// contracts expect, computed exactly as Solidity does. ABIs are copied from
// deployments/ by `npm run abi:sync`.

import { erc20Abi, keccak256, parseUnits, stringToHex, toHex, type Abi, type Address, type Hex } from "viem";
import deployment from "./abi/deployment.json";
import MineNetRegistry from "./abi/MineNetRegistry.json";
import LicenceRegistry from "./abi/LicenceRegistry.json";
import MineSiteRegistry from "./abi/MineSiteRegistry.json";
import WorkforceManager from "./abi/WorkforceManager.json";
import SiteOperations from "./abi/SiteOperations.json";
import LotPassport from "./abi/LotPassport.json";
import InspectionRegistry from "./abi/InspectionRegistry.json";
import Marketplace from "./abi/Marketplace.json";
import EscrowManager from "./abi/EscrowManager.json";
import DeliveryManager from "./abi/DeliveryManager.json";
import CurrencyManager from "./abi/CurrencyManager.json";
import PayrollEngine from "./abi/PayrollEngine.json";
import SupplyChain from "./abi/SupplyChain.json";
import CertificateRegistry from "./abi/CertificateRegistry.json";
import LotFinance from "./abi/LotFinance.json";
import B2B from "./abi/B2B.json";
import B2BServices from "./abi/B2BServices.json";
import AuditRegistry from "./abi/AuditRegistry.json";
import LotTagRegistry from "./abi/LotTagRegistry.json";
import CargoTracker from "./abi/CargoTracker.json";
import MineralPriceOracle from "./abi/MineralPriceOracle.json";
import OracleRateFeed from "./abi/OracleRateFeed.json";

export const CHAIN_ID = deployment.chainId; // 84532, Base Sepolia
export const ADMIN_ADDRESS = deployment.admin.toLowerCase();

const at = (name: keyof typeof deployment.contracts) => deployment.contracts[name] as Address;

/** One contract: address + ABI, ready for viem / wagmi. */
export const C = {
  registry: { address: at("MineNetRegistry"), abi: MineNetRegistry as Abi },
  licences: { address: at("LicenceRegistry"), abi: LicenceRegistry as Abi },
  sites: { address: at("MineSiteRegistry"), abi: MineSiteRegistry as Abi },
  workforce: { address: at("WorkforceManager"), abi: WorkforceManager as Abi },
  siteOps: { address: at("SiteOperations"), abi: SiteOperations as Abi },
  passport: { address: at("LotPassport"), abi: LotPassport as Abi },
  inspections: { address: at("InspectionRegistry"), abi: InspectionRegistry as Abi },
  market: { address: at("Marketplace"), abi: Marketplace as Abi },
  escrow: { address: at("EscrowManager"), abi: EscrowManager as Abi },
  delivery: { address: at("DeliveryManager"), abi: DeliveryManager as Abi },
  currencies: { address: at("CurrencyManager"), abi: CurrencyManager as Abi },
  payroll: { address: at("PayrollEngine"), abi: PayrollEngine as Abi },
  supplyChain: { address: at("SupplyChain"), abi: SupplyChain as Abi },
  certificates: { address: at("CertificateRegistry"), abi: CertificateRegistry as Abi },
  lotFinance: { address: at("LotFinance"), abi: LotFinance as Abi },
  b2b: { address: at("B2B"), abi: B2B as Abi },
  b2bServices: { address: at("B2BServices"), abi: B2BServices as Abi },
  audits: { address: at("AuditRegistry"), abi: AuditRegistry as Abi },
  tags: { address: at("LotTagRegistry"), abi: LotTagRegistry as Abi },
  cargo: { address: at("CargoTracker"), abi: CargoTracker as Abi },
  priceOracle: { address: at("MineralPriceOracle"), abi: MineralPriceOracle as Abi },
  rateFeed: { address: at("OracleRateFeed"), abi: OracleRateFeed as Abi },
} as const;
export type ContractRef = (typeof C)[keyof typeof C];

/** Circle's test USDC on Base Sepolia (6 decimals): the settlement token for sales. */
export const USDC = { address: "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as Address, abi: erc20Abi, decimals: 6 } as const;

/* -------------------------------------------------------------------- ids */

/** keccak256 of a fixed string, e.g. a role, mineral or licence type. */
export const id = (s: string) => keccak256(toHex(s));
/** A left-aligned bytes32 string (Solidity `bytes32("USD")`). */
export const short32 = (s: string) => stringToHex(s, { size: 32 });

export const ROLES = ["MINER", "BUYER", "TRANSPORTER", "WAREHOUSE", "REFINERY", "PROCESSOR", "INSPECTOR", "AUDITOR", "REGULATOR", "CUSTOMS", "FINANCIER", "INSURER", "ORACLE", "ACCREDITOR"] as const;
export type RoleName = (typeof ROLES)[number];
export const roleId = (r: RoleName) => id(`${r}_ROLE`);

export const MINERALS = ["GOLD", "CASSITERITE", "COLTAN", "WOLFRAMITE", "TIN", "TANTALUM", "TUNGSTEN"] as const;
export type MineralName = (typeof MINERALS)[number];
export const mineralId = (m: MineralName) => id(m);

export const MINING_LICENCE = id("MINING_LICENCE");
/** Inspector coverage: the exact district name as recorded on the site, or national. */
export const districtKey = (district: string) => id(district);
export const NATIONAL = id("NATIONAL");

/** Solidity enums, by index. */
export const SiteSeat = { Manager: 0, Hr: 1, Inspector: 2 } as const;
export const Validation = { Unvalidated: 0, Green: 1, Yellow: 2, Red: 3 } as const;
export const InspectorateKind = { None: 0, StateInspectorate: 1, TraceabilityOperator: 2 } as const;
export const PriceModel = { FixedTotal: 0, PerKilogram: 1 } as const;
export const Condition = { NotAssessed: 0, Good: 1, Damaged: 2, SealBroken: 3 } as const;

/* ------------------------------------------------------------------ units */

/** Kilograms (form input) → grams on-chain. */
export const kgToGrams = (kg: string | number) => BigInt(Math.round(Number(kg) * 1000));
/** USD amount → 6-decimal units (USD pricing currency and USDC). */
export const usd6 = (v: string | number) => parseUnits(String(v), 6);
/** A unix time `days` from now. */
export const daysFromNow = (days: number) => BigInt(Math.floor(Date.now() / 1000) + Math.round(days * 86_400));
/** A yyyy-mm-dd date input → unix seconds (end of that day, UTC). */
export const dateToUnix = (d: string) => BigInt(Math.floor(Date.parse(`${d}T23:59:59Z`) / 1000));
/** A fresh random bytes32 (worker ids, org ids, lot ids). */
export const randomId = (): Hex => toHex(crypto.getRandomValues(new Uint8Array(32)));
/** Degrees → the contracts' degrees × 1e6. */
export const microDegrees = (deg: string | number) => Math.round(Number(deg) * 1e6);

/** An organisation's bytes32 id from its short name ("RMB" → keccak256("ORG:RMB")), so anyone can re-derive it. */
export const orgIdOf = (name: string) => id(`ORG:${name.trim().toUpperCase()}`);

/**
 * Which institution licenses each role (MineNetRegistry.setRoleAuthority).
 * RMB: mining and minerals trade; RRA: bonded warehouses and customs; RURA:
 * goods-transport operators; BNR: insurers and lenders. Outside inspectors:
 * every institution keeps its own roster in InspectionRegistry (its officers or
 * inspection companies it approves); INSPECTOR here only says who registers
 * inspection companies on the registry. Inside inspectors: company site seats.
 */
export const LICENSING: Partial<Record<RoleName, string>> = {
  MINER: "RMB",
  REFINERY: "RMB",
  PROCESSOR: "RMB",
  BUYER: "RMB",
  INSPECTOR: "RMB",
  WAREHOUSE: "RRA",
  CUSTOMS: "RRA",
  TRANSPORTER: "RURA",
  INSURER: "BNR",
  FINANCIER: "BNR",
};
export const INSTITUTIONS = ["RMB", "RRA", "RURA", "BNR"] as const;
/** Full names of the licensing institutions, for menus. */
export const INSTITUTION_NAMES: Record<(typeof INSTITUTIONS)[number], string> = {
  RMB: "RMB · Rwanda Mines, Petroleum and Gas Board",
  RRA: "RRA · Rwanda Revenue Authority",
  RURA: "RURA · Rwanda Utilities Regulatory Authority",
  BNR: "BNR · National Bank of Rwanda",
};
/** Institutions as [value, label] menu options. */
export const INSTITUTION_OPTIONS = INSTITUTIONS.map((n) => [n, INSTITUTION_NAMES[n]] as [string, string]);
