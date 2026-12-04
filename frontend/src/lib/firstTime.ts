// First-run (empty state) rules and copy for every portal dashboard.
//
// A dashboard shows the empty first-run screen when:
//   1. a wallet is connected that is not the demo account, and it has not
//      chosen to "explore with sample data" (a brand-new account), or
//   2. the portal has no records at all.
// Visitors with no wallet connected still browse the demo data.

import type { AppData } from "./data";
import { walletSeed } from "./walletData";

export const DEMO_WALLET = walletSeed.roleRequests[0].address;

export type PortalKey = "miner" | "trade" | "transporter" | "warehouse" | "supply" | "insurer" | "compliance" | "customs" | "inspector" | "regulator" | "admin";

/** Rule 1: a connected wallet that is new to the app. */
export const isNewAccount = (s: AppData) => Boolean(s.walletAddress) && s.walletAddress !== DEMO_WALLET && !s.demoOptIn.includes(s.walletAddress);

/** Rule 2: portals where we can tell from the data that nothing has been added yet. */
export const NO_DATA: Partial<Record<PortalKey, (s: AppData) => boolean>> = {
  miner: (s) => !s.sites.length && !s.lots.length && !s.records.length,
  supply: (s) => !s.shipments.length && !s.stock.length,
  warehouse: (s) => !s.whBays.length && !s.whInbound.length,
  compliance: (s) => !s.cases.length && !s.lots.length,
};

export type FirstRunStep = { title: string; text: string; href: string };
export type FirstRunCopy = { portal: string; headline: string; intro: string; cta: { label: string; href: string }; steps: FirstRunStep[]; stats: string[] };

export const FIRST_RUN: Record<PortalKey, FirstRunCopy> = {
  miner: {
    portal: "Miner workspace",
    headline: "Let's set up your mining operation",
    intro: "Your wallet is connected. Add your first site and MineNet will start tracking every lot you extract, from the pit to the buyer.",
    cta: { label: "Register your first site", href: "/miner/mining-sites" },
    stats: ["Mining sites", "Mineral lots", "Extraction recorded", "Pending inspections"],
    steps: [
      { title: "Register a mining site", text: "Add the location, minerals and licence number.", href: "/miner/mining-sites" },
      { title: "Upload your licences", text: "RDB registration and mining licence, kept encrypted.", href: "/miner/documents" },
      { title: "Invite your team", text: "Site managers, drillers and HR get their own access.", href: "/miner/team" },
      { title: "Record your first lot", text: "Every lot gets a digital passport you can verify.", href: "/miner/mineral-lots" },
    ],
  },
  trade: {
    portal: "Trade desk",
    headline: "Start trading on MineNet",
    intro: "Publish a listing or browse verified lots. Every sale is backed by escrow and a full lot history.",
    cta: { label: "Create your first listing", href: "/trade/listings" },
    stats: ["Open listings", "Offers", "Orders", "Contracts"],
    steps: [
      { title: "Browse the marketplace", text: "See verified lots from licensed miners.", href: "/trade/marketplace" },
      { title: "Create a listing", text: "Set the mineral, grade, quantity and price.", href: "/trade/listings" },
      { title: "Add a trading partner", text: "Save the companies you buy from or sell to.", href: "/trade/partners" },
    ],
  },
  transporter: {
    portal: "Transport desk",
    headline: "Get your fleet ready",
    intro: "Add your vehicles and drivers, then accept pickups. Every handover is recorded and signed.",
    cta: { label: "Add a vehicle", href: "/transporter/fleet" },
    stats: ["Active trips", "Ready for pickup", "Delivered this month", "Incidents"],
    steps: [
      { title: "Add your vehicles", text: "Plates, capacity and tracker details.", href: "/transporter/fleet" },
      { title: "Review transport contracts", text: "See the routes and terms offered to you.", href: "/transporter/contracts" },
      { title: "Check for pickups", text: "Lots that are waiting for a carrier.", href: "/transporter/pickup" },
    ],
  },
  warehouse: {
    portal: "Warehouse",
    headline: "Set up your warehouse",
    intro: "Define your bays and depositors, and MineNet tracks every lot that comes in and goes out.",
    cta: { label: "Set up your bays", href: "/warehouse/bays" },
    stats: ["Lots in store", "Capacity used", "Expected deliveries", "Release requests"],
    steps: [
      { title: "Set up your bays", text: "Name them and set capacity in kilograms.", href: "/warehouse/bays" },
      { title: "Add depositors", text: "The companies that store lots with you.", href: "/warehouse/depositors" },
      { title: "Invite your team", text: "Storekeepers and counters get their own access.", href: "/warehouse/team" },
    ],
  },
  supply: {
    portal: "Supply chain",
    headline: "Bring in your first shipment",
    intro: "Receive lots, process them and ship them on. Origin and chain of custody stay attached to every kilogram.",
    cta: { label: "Receive a shipment", href: "/supply/shipments" },
    stats: ["Active shipments", "In transit", "Stock", "Processing"],
    steps: [
      { title: "Receive a shipment", text: "Scan the lot tag when it arrives.", href: "/supply/shipments" },
      { title: "Set up your inventory", text: "See what you hold, by mineral and status.", href: "/supply/inventory" },
      { title: "Start processing", text: "Record batches through processing and refining.", href: "/supply/processing" },
    ],
  },
  insurer: {
    portal: "Insurer",
    headline: "Welcome to your insurer workspace",
    intro: "Review cover requests on verified lots, set your terms and manage claims in one place.",
    cta: { label: "Review requests", href: "/insurer/requests" },
    stats: ["Active policies", "Requests", "Exposure", "Claims paid"],
    steps: [
      { title: "Review cover requests", text: "Lots whose owners are asking for insurance.", href: "/insurer/requests" },
      { title: "Set up risk rules", text: "Define what you will and will not cover.", href: "/insurer/risk" },
      { title: "Add your clients", text: "Keep your insured companies together.", href: "/insurer/clients" },
    ],
  },
  compliance: {
    portal: "Compliance",
    headline: "Start your compliance reviews",
    intro: "Check sites, certificates and lots against the rules, and open a case when something looks wrong.",
    cta: { label: "Review sites", href: "/compliance/sites" },
    stats: ["Open cases", "Sites reviewed", "Verifications", "Audits"],
    steps: [
      { title: "Review mining sites", text: "Licences, validation and location checks.", href: "/compliance/sites" },
      { title: "Check lot verification", text: "Confirm origin and mass balance.", href: "/compliance/verification" },
      { title: "Open a case", text: "Flag an issue and track it to closure.", href: "/compliance/cases" },
    ],
  },
  customs: {
    portal: "Customs",
    headline: "Ready to clear your first consignment",
    intro: "Consignments appear here as exporters submit them. Check tags, valuation and certificates before release.",
    cta: { label: "Open consignments", href: "/customs/consignments" },
    stats: ["Pending review", "Physical inspection", "Tax holds", "Cleared"],
    steps: [
      { title: "Open consignments", text: "Review what exporters have submitted.", href: "/customs/consignments" },
      { title: "Verify tags and seals", text: "Scan the bag tags against the lot record.", href: "/customs/tags" },
      { title: "Check certificates", text: "ICGLR and RRA documents for each lot.", href: "/customs/certificates" },
    ],
  },
  inspector: {
    portal: "Inspector",
    headline: "Your inspection queue is empty",
    intro: "Inspections assigned to you will show up here. You can also review lots and workers at the sites you cover.",
    cta: { label: "Open your queue", href: "/inspector/queue" },
    stats: ["Pending reports", "Lots to check", "On hold", "Escalations"],
    steps: [
      { title: "Open your queue", text: "Inspections waiting for your decision.", href: "/inspector/queue" },
      { title: "Check lots", text: "Confirm grade and weight before they move.", href: "/inspector/lots" },
      { title: "Review site workers", text: "Attendance and safety at your sites.", href: "/inspector/workers" },
    ],
  },
  regulator: {
    portal: "Regulator",
    headline: "Welcome to the regulatory dashboard",
    intro: "Oversee concessions, inspections and extraction caps. Alerts will appear here as operators report activity.",
    cta: { label: "View concessions", href: "/regulator/concessions" },
    stats: ["Active sites", "Suspended", "Near cap", "Open incidents"],
    steps: [
      { title: "View concessions", text: "Every licensed site in your jurisdiction.", href: "/regulator/concessions" },
      { title: "Schedule inspections", text: "Plan visits and assign inspectors.", href: "/regulator/schedule" },
      { title: "Review the ledger", text: "The append-only record of every decision.", href: "/regulator/ledger" },
    ],
  },
  admin: {
    portal: "Protocol admin",
    headline: "Set up the network",
    intro: "Onboard regulators, define who can do what, and watch activity across the network.",
    cta: { label: "Onboard a regulator", href: "/admin/regulators" },
    stats: ["Regulators", "Participants", "Roles enabled", "Actions (7 days)"],
    steps: [
      { title: "Onboard a regulator", text: "Give an institution licensing authority.", href: "/admin/regulators" },
      { title: "Enable roles", text: "Choose which roles can join the network.", href: "/admin/roles" },
      { title: "Review participants", text: "Approve and manage companies.", href: "/admin/participants" },
    ],
  },
};
