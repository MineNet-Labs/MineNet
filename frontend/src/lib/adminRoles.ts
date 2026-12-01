// Participant role pages: plain data, safe to import from server components.
import type { ProtocolRole } from "./adminData";

/** URL segment and plural name for each participant role's page (/admin/participants/<slug>). */
export const ROLE_PAGES: { role: ProtocolRole; slug: string; plural: string }[] = [
  { role: "MINER", slug: "miners", plural: "Miners" },
  { role: "REFINERY", slug: "refineries", plural: "Refineries" },
  { role: "PROCESSOR", slug: "processors", plural: "Processors" },
  { role: "BUYER", slug: "buyers", plural: "Buyers & traders" },
  { role: "TRANSPORTER", slug: "transporters", plural: "Transporters" },
  { role: "WAREHOUSE", slug: "warehouses", plural: "Warehouses" },
  { role: "INSPECTOR", slug: "inspectors", plural: "Inspectors" },
  { role: "AUDITOR", slug: "auditors", plural: "Auditors" },
  { role: "CUSTOMS", slug: "customs", plural: "Customs" },
  { role: "FINANCIER", slug: "financiers", plural: "Financiers" },
  { role: "INSURER", slug: "insurers", plural: "Insurers" },
  { role: "ACCREDITOR", slug: "accreditors", plural: "Accreditors" },
  { role: "ORACLE", slug: "oracles", plural: "Oracles" },
];
export const rolePage = (slug: string) => ROLE_PAGES.find((r) => r.slug === slug);
