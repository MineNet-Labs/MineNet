// The contract actions that have no dedicated screen, grouped by who performs
// them. Rendered with <ActionList>; each signs its function through send().

import { list, pctToBps, uint, type ContractAction } from "./ContractActions";
import { AUDIT_SCHEMES } from "./AuditDesk";
import { C, dateToUnix, id, kgToGrams, microDegrees, mineralId, orgIdOf, roleId, short32, usd6, type MineralName, type RoleName } from "@/lib/chain/contracts";
import type { Address, Hex } from "viem";

/** Company short name, or an org id pasted as 0x + 64 hex. */
const org = (v: string) => (/^0x[0-9a-fA-F]{64}$/.test(v.trim()) ? (v.trim() as Hex) : orgIdOf(v));
const addr = (v: string) => v.trim() as Address;
const bool = (v: string) => v === "yes";
/** Unix day number of a yyyy-mm-dd date (the payroll engine's day). */
const dayOf = (d: string) => BigInt(Math.floor(Date.parse(`${d}T00:00:00Z`) / 86_400_000));
const days = (v: string) => list(v).map(dayOf);
const certTypes = (v: string) => list(v).map((n) => id(n.toUpperCase()));

const lot = { name: "lot", label: "Lot #", kind: "number" } as const;
const reason = { name: "reason", label: "Reason", kind: "textarea" } as const;
const agreement = { name: "agreement", label: "Agreement #", kind: "number" } as const;
const delivery = { name: "index", label: "Delivery / job index", kind: "number", hint: "0 for the first one" } as const;
const shipment = { name: "shipment", label: "Shipment #", kind: "number" } as const;

/* ------------------------------------------------------------ regulator */

export const REGULATOR_LICENCES: ContractAction[] = [
  { title: "Renew a licence", hint: "Extends a licence your institution issued.", contract: C.licences, fn: "renewLicence", evidence: "LICENCE_RENEWAL", files: true, fields: [{ name: "licence", label: "Licence #", kind: "number" }, { name: "until", label: "Valid until", kind: "date" }], args: (v, h) => [uint(v.licence, "Licence #"), dateToUnix(v.until), h] },
  { title: "Suspend a licence", hint: "The holder cannot operate under it until reinstated.", contract: C.licences, fn: "suspendLicence", evidence: "LICENCE_SUSPENSION", files: true, danger: true, fields: [{ name: "licence", label: "Licence #", kind: "number" }, reason], args: (v, h) => [uint(v.licence, "Licence #"), h] },
  { title: "Reinstate a licence", hint: "Lifts a suspension.", contract: C.licences, fn: "reinstateLicence", evidence: "LICENCE_REINSTATEMENT", fields: [{ name: "licence", label: "Licence #", kind: "number" }, reason], args: (v, h) => [uint(v.licence, "Licence #"), h] },
  { title: "Revoke a licence", hint: "Permanent. Concessions under it stop producing.", contract: C.licences, fn: "revokeLicence", evidence: "LICENCE_REVOCATION", files: true, danger: true, fields: [{ name: "licence", label: "Licence #", kind: "number" }, reason], args: (v, h) => [uint(v.licence, "Licence #"), h] },
  { title: "Send an expiry notice", hint: "Emits the renewal reminder for a licence near expiry.", contract: C.licences, fn: "sendNotice", fields: [{ name: "licence", label: "Licence #", kind: "number" }], args: (v) => [uint(v.licence, "Licence #")] },
];

export const REGULATOR_PARTICIPANTS: ContractAction[] = [
  { title: "Suspend a company", hint: "Every wallet of the company is blocked from acting.", contract: C.registry, fn: "suspendOrg", evidence: "ORG_SUSPENSION", files: true, danger: true, fields: [{ name: "org", label: "Company", kind: "org" }, reason], args: (v, h) => [org(v.org), h] },
  { title: "Reinstate a company", hint: "Lifts a company suspension.", contract: C.registry, fn: "reinstateOrg", evidence: "ORG_REINSTATEMENT", fields: [{ name: "org", label: "Company", kind: "org" }, reason], args: (v, h) => [org(v.org), h] },
  { title: "Reinstate a wallet", hint: "Lifts the suspension of one account.", contract: C.registry, fn: "reinstate", evidence: "ACCOUNT_REINSTATEMENT", fields: [{ name: "account", label: "Wallet", kind: "address" }, reason], args: (v, h) => [addr(v.account), h] },
  { title: "Revoke a role", hint: "Removes a role your institution licenses from a wallet.", contract: C.registry, fn: "revokeRoleByAuthority", evidence: "ROLE_REVOCATION", danger: true, fields: [{ name: "account", label: "Wallet", kind: "address" }, { name: "role", label: "Role", kind: "role" }, reason], args: (v, h) => [addr(v.account), roleId(v.role as RoleName), h] },
  { title: "Update a participant licence", hint: "Records a renewed company licence and its expiry on the wallet.", contract: C.registry, fn: "updateLicence", evidence: "PARTICIPANT_LICENCE", files: true, fields: [{ name: "account", label: "Wallet", kind: "address" }, { name: "until", label: "Licence valid until", kind: "date" }, { name: "licenceNo", label: "Licence number", kind: "text" }], args: (v, h) => [addr(v.account), h, dateToUnix(v.until)] },
  { title: "Change a wallet's role", hint: "Moves a wallet from one role to another your institution licenses.", contract: C.registry, fn: "changeRole", fields: [{ name: "account", label: "Wallet", kind: "address" }, { name: "from", label: "From role", kind: "role" }, { name: "to", label: "To role", kind: "role" }], args: (v) => [addr(v.account), roleId(v.from as RoleName), roleId(v.to as RoleName)] },
];

export const REGULATOR_CORRECTIONS: ContractAction[] = [
  { title: "Re-baseline a lot's weight", hint: "After investigating a weight mismatch, accept the true weight.", contract: C.supplyChain, fn: "rebaseline", evidence: "LOT_REBASELINE", files: true, fields: [lot, { name: "kg", label: "True weight (kg)", kind: "number" }, reason], args: (v, h) => [uint(v.lot, "Lot #"), kgToGrams(v.kg), h] },
  { title: "Correct a passport event", hint: "Attaches a corrected record to one event of a lot's passport (the original stays visible).", contract: C.passport, fn: "correctEvent", evidence: "EVENT_CORRECTION", files: true, fields: [lot, { name: "event", label: "Event index", kind: "number", hint: "0 = first event" }, reason], args: (v, h) => [uint(v.lot, "Lot #"), uint(v.event, "Event index"), h] },
  { title: "Verify a declared reserve", hint: "Independent check of a reserve the company declared.", contract: C.sites, fn: "verifyReserve", evidence: "RESERVE_VERIFICATION", files: true, fields: [{ name: "site", label: "Site #", kind: "number" }, { name: "mineral", label: "Mineral", kind: "mineral" }, { name: "notes", label: "Findings", kind: "textarea" }], args: (v, h) => [uint(v.site, "Site #"), mineralId(v.mineral as MineralName), h] },
  { title: "Reduce recorded extraction", hint: "Removes extraction that was over-reported and not yet lotted.", contract: C.sites, fn: "reduceExtraction", evidence: "EXTRACTION_REDUCTION", fields: [{ name: "site", label: "Site #", kind: "number" }, { name: "mineral", label: "Mineral", kind: "mineral" }, { name: "kg", label: "Quantity to remove (kg)", kind: "number" }, reason], args: (v, h) => [uint(v.site, "Site #"), mineralId(v.mineral as MineralName), kgToGrams(v.kg), h] },
  {
    title: "Correct a site's location",
    hint: "Fixes the surveyed coordinates and administrative location of a site.",
    contract: C.sites,
    fn: "correctSiteLocation",
    evidence: "SITE_SURVEY",
    files: true,
    fields: [{ name: "site", label: "Site #", kind: "number" }, { name: "lat", label: "Latitude", kind: "text", placeholder: "-1.9441" }, { name: "lon", label: "Longitude", kind: "text", placeholder: "30.0619" }, { name: "elev", label: "Elevation (m)", kind: "number" }, { name: "province", label: "Province", kind: "text" }, { name: "district", label: "District", kind: "text" }, { name: "sector", label: "Sector", kind: "text" }, { name: "cell", label: "Cell", kind: "text" }, { name: "village", label: "Village", kind: "text" }],
    args: (v, h) => [uint(v.site, "Site #"), { latitude: microDegrees(v.lat), longitude: microDegrees(v.lon), elevation: Math.round(Number(v.elev)), province: v.province, district: v.district, sector: v.sector, cell: v.cell, village: v.village }, h],
  },
  { title: "Assign a lot inspector", hint: "Names an inspector for one lot outside the random draw.", contract: C.supplyChain, fn: "assignInspector", fields: [lot, { name: "inspector", label: "Inspector wallet", kind: "address" }], args: (v) => [uint(v.lot, "Lot #"), addr(v.inspector)] },
  { title: "Unassign a lot inspector", hint: "Removes an inspector from a lot.", contract: C.supplyChain, fn: "unassignInspector", fields: [lot, { name: "inspector", label: "Inspector wallet", kind: "address" }], args: (v) => [uint(v.lot, "Lot #"), addr(v.inspector)] },
];

/* -------------------------------------------------------------- company */

export const COMPANY_ACTIONS: ContractAction[] = [
  { title: "Request an extra role", hint: "Ask the licensing institution for another role (e.g. BUYER). It decides on-chain.", contract: C.registry, fn: "requestRole", evidence: "ROLE_REQUEST", files: true, fields: [{ name: "role", label: "Role", kind: "role" }, { name: "why", label: "Why you need it", kind: "textarea" }], args: (v, h) => [roleId(v.role as RoleName), h] },
  { title: "Cancel a role request", hint: "Withdraws a pending role request.", contract: C.registry, fn: "cancelRoleRequest", fields: [{ name: "role", label: "Role", kind: "role" }], args: (v) => [roleId(v.role as RoleName)] },
  { title: "Set the payout wallet", hint: "Where sale proceeds and fees for your company are paid.", contract: C.registry, fn: "setOrgPayout", fields: [{ name: "org", label: "Your company", kind: "org" }, { name: "payout", label: "Payout wallet", kind: "address" }], args: (v) => [org(v.org), addr(v.payout)] },
  { title: "Close a site", hint: "Permanent closure after rehabilitation. Needs the rehabilitation certificate.", contract: C.sites, fn: "closeSite", evidence: "REHABILITATION_CERTIFICATE", files: true, danger: true, fields: [{ name: "site", label: "Site #", kind: "number" }, { name: "cert", label: "Certificate number", kind: "text" }], args: (v, h) => [uint(v.site, "Site #"), h] },
  { title: "Declare a lot's grade", hint: "Your declared grade, before inspection. A large gap to the measured grade raises a flag.", contract: C.supplyChain, fn: "declareGrade", fields: [lot, { name: "grade", label: "Grade (%)", kind: "number" }], args: (v) => [uint(v.lot, "Lot #"), pctToBps(v.grade)] },
  { title: "Split a lot", hint: "Splits an inspected lot into smaller inspected lots, e.g. to sell part. Weights must add up to the lot's weight.", contract: C.supplyChain, fn: "splitLot", evidence: "LOT_SPLIT", files: true, fields: [lot, { name: "weights", label: "Child weights (kg)", kind: "text", placeholder: "400, 600", hint: "At least two, comma separated" }], args: (v, h) => { const w = list(v.weights).map((x) => kgToGrams(x)); if (w.length < 2) throw new Error("Give at least two weights"); return [uint(v.lot, "Lot #"), w, h]; } },
  { title: "Cancel a custody handover", hint: "Withdraws a handover the next custodian has not confirmed yet.", contract: C.passport, fn: "cancelCustodyTransfer", evidence: "CUSTODY_CANCELLATION", fields: [lot, reason], args: (v, h) => [uint(v.lot, "Lot #"), h] },
  { title: "Replace a lot tag", hint: "Binds a new tag to a lot whose tag was damaged or lost.", contract: C.tags, fn: "replaceTag", evidence: "TAG_REPLACEMENT", fields: [lot, { name: "tag", label: "New tag code", kind: "text" }, reason], args: (v, h) => [uint(v.lot, "Lot #"), id(v.tag.trim()), h] },
  { title: "Allow a processor for all your lots", hint: "Lets one processor or refinery process any of your lots (ERC-721 approval for all). Set No to withdraw.", contract: C.passport, fn: "setApprovalForAll", fields: [{ name: "operator", label: "Processor wallet", kind: "address" }, { name: "on", label: "Allowed", kind: "bool" }], args: (v) => [addr(v.operator), bool(v.on)] },
  { title: "Remove an assignee from a lot", hint: "Removes a customs agent or other assignee you named.", contract: C.supplyChain, fn: "unassign", fields: [lot, { name: "account", label: "Wallet", kind: "address" }], args: (v) => [uint(v.lot, "Lot #"), addr(v.account)] },
  {
    title: "Update a listing",
    hint: "New price, delivery window, expiry or terms for one of your listings (USD).",
    contract: C.market,
    fn: "updateListing",
    evidence: "LISTING_TERMS",
    fields: [{ name: "listing", label: "Listing #", kind: "number" }, { name: "model", label: "Pricing", kind: "select", options: [["1", "Per kilogram"], ["0", "Fixed total"]] }, { name: "price", label: "Price (USD)", kind: "number" }, { name: "window", label: "Delivery window (days)", kind: "number", defaultValue: "14" }, { name: "expires", label: "Listing expires", kind: "date" }, { name: "terms", label: "Terms", kind: "textarea", optional: true }],
    args: (v, h) => [uint(v.listing, "Listing #"), { priceCurrency: short32("USD"), priceModel: Number(v.model), price: usd6(v.price), deliveryWindow: Number(v.window) * 86_400, expiresAt: dateToUnix(v.expires), termsHash: h }],
  },
  { title: "Set your preferred currency", hint: "The currency prices are shown in for you on the marketplace.", contract: C.market, fn: "setPreferredCurrency", fields: [{ name: "code", label: "Currency code", kind: "select", options: [["USD", "USD"], ["RWF", "RWF"]] }], args: (v) => [short32(v.code)] },
];

/* ------------------------------------------------------------ logistics */

export const LOGISTICS_ACTIONS: ContractAction[] = [
  { title: "Cancel a shipment", hint: "Before pickup. The lot stays with its custodian.", contract: C.delivery, fn: "cancelShipment", evidence: "SHIPMENT_CANCELLATION", danger: true, fields: [shipment, reason], args: (v, h) => [uint(v.shipment, "Shipment #"), h] },
  { title: "Set the receiver", hint: "Names who receives the shipment at the destination (only its reference goes on-chain).", contract: C.delivery, fn: "setReceiver", fields: [shipment, { name: "receiver", label: "Receiver reference", kind: "text", placeholder: "Gate 3, Kigali bonded warehouse" }], args: (v) => [uint(v.shipment, "Shipment #"), id(v.receiver.trim())] },
  { title: "Choose a hold outcome", hint: "When a shipment is on hold, the buyer chooses to continue or cancel.", contract: C.delivery, fn: "chooseHoldOutcome", fields: [shipment, { name: "choice", label: "Outcome", kind: "select", options: [["1", "Continue the delivery"], ["2", "Cancel the delivery"]] }], args: (v) => [uint(v.shipment, "Shipment #"), Number(v.choice)] },
  { title: "Resolve a hold", hint: "Arbiter's decision on a held shipment.", contract: C.delivery, fn: "resolveHold", evidence: "HOLD_RESOLUTION", files: true, fields: [shipment, { name: "cancel", label: "Cancel the delivery?", kind: "bool", defaultValue: "no" }, reason], args: (v, h) => [uint(v.shipment, "Shipment #"), bool(v.cancel), h] },
  { title: "Expire a hold", hint: "Ends a hold nobody acted on within its window.", contract: C.delivery, fn: "expireHold", fields: [shipment], args: (v) => [uint(v.shipment, "Shipment #")] },
  { title: "Register a GPS tracker", hint: "Adds a sealed GPS device; its wallet signs position reports.", contract: C.cargo, fn: "registerTracker", fields: [{ name: "tracker", label: "Tracker serial", kind: "text" }, { name: "device", label: "Device wallet", kind: "address" }], args: (v) => [id(v.tracker.trim()), addr(v.device)] },
  { title: "Attach a tracker to a shipment", hint: "Links the device to a shipment for live positions.", contract: C.cargo, fn: "attachTracker", fields: [shipment, { name: "tracker", label: "Tracker serial", kind: "text" }], args: (v) => [uint(v.shipment, "Shipment #"), id(v.tracker.trim())] },
  { title: "Report a position", hint: "A position fix (normally sent by the device itself).", contract: C.cargo, fn: "reportPosition", fields: [shipment, { name: "lat", label: "Latitude", kind: "text" }, { name: "lon", label: "Longitude", kind: "text" }, { name: "alerts", label: "Alerts", kind: "select", options: [["0", "None"], ["1", "Seal tamper"], ["2", "Low battery"], ["3", "Tamper and low battery"]] }], args: (v) => [uint(v.shipment, "Shipment #"), microDegrees(v.lat), microDegrees(v.lon), BigInt(Math.floor(Date.now() / 1000)), Number(v.alerts)] },
  { title: "Report a route deviation", hint: "The truck left the agreed route: flags the shipment.", contract: C.cargo, fn: "reportRouteDeviation", evidence: "ROUTE_DEVIATION", files: true, danger: true, fields: [shipment, { name: "what", label: "What happened", kind: "textarea" }], args: (v, h) => [uint(v.shipment, "Shipment #"), h] },
  { title: "Enable or disable a tracker", hint: "Takes a lost or faulty device out of service.", contract: C.cargo, fn: "setTrackerActive", fields: [{ name: "tracker", label: "Tracker serial", kind: "text" }, { name: "active", label: "Active", kind: "bool" }], args: (v) => [id(v.tracker.trim()), bool(v.active)] },
];

/* ----------------------------------------------------------- agreements */

export const SUPPLY_AGREEMENT_ACTIONS: ContractAction[] = [
  { title: "Request a delivery adjustment", hint: "Propose a different quantity, price or due date for one delivery.", contract: C.b2b, fn: "requestAdjustment", fields: [agreement, delivery, { name: "kg", label: "Quantity (kg)", kind: "number" }, { name: "price", label: "Price per kg (USD)", kind: "number" }, { name: "due", label: "Due", kind: "date" }], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index"), kgToGrams(v.kg), usd6(v.price), dateToUnix(v.due)] },
  { title: "Confirm an adjustment", hint: "The other party accepts the proposed adjustment.", contract: C.b2b, fn: "confirmAdjustment", fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Withdraw an adjustment", hint: "Clears a pending adjustment request.", contract: C.b2b, fn: "clearAdjustment", fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Reject a flagged delivery", hint: "Refuse a delivery that arrived flagged (weight or grade off).", contract: C.b2b, fn: "rejectFlaggedDelivery", danger: true, fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Offer a settlement", hint: "In a dispute, offer to pay this much for the goods (USD).", contract: C.b2b, fn: "offerSettlement", fields: [agreement, delivery, { name: "amount", label: "Amount (USD)", kind: "number" }], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index"), usd6(v.amount)] },
  { title: "Arbitrate a dispute", hint: "The named arbiter awards the goods amount (USD).", contract: C.b2b, fn: "arbitrate", evidence: "ARBITRATION_AWARD", files: true, fields: [agreement, delivery, { name: "amount", label: "Award for the goods (USD)", kind: "number" }, reason], args: (v, h) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index"), usd6(v.amount), h] },
  { title: "Mark a delivery defaulted", hint: "The seller missed a delivery past its grace period.", contract: C.b2b, fn: "markDefaulted", danger: true, fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Close a missed delivery", hint: "Closes a missed delivery so the schedule moves on.", contract: C.b2b, fn: "closeMissed", fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Terminate for cause", hint: "Ends the agreement after a material breach.", contract: C.b2b, fn: "terminateForCause", evidence: "TERMINATION", files: true, danger: true, fields: [agreement, reason], args: (v, h) => [uint(v.agreement, "Agreement #"), h] },
];

export const SERVICE_AGREEMENT_ACTIONS: ContractAction[] = [
  { title: "Offer a settlement", hint: "In a dispute over a job, offer to pay this much (USD).", contract: C.b2bServices, fn: "offerSettlement", fields: [agreement, delivery, { name: "amount", label: "Amount (USD)", kind: "number" }], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index"), usd6(v.amount)] },
  { title: "Arbitrate a dispute", hint: "The named arbiter awards the amount for the job (USD).", contract: C.b2bServices, fn: "arbitrate", evidence: "ARBITRATION_AWARD", files: true, fields: [agreement, delivery, { name: "amount", label: "Award (USD)", kind: "number" }, reason], args: (v, h) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index"), usd6(v.amount), h] },
  { title: "Mark a job defaulted", hint: "The provider missed a job past its grace period.", contract: C.b2bServices, fn: "markDefaulted", danger: true, fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Close a missed job", hint: "Closes a missed job so the schedule moves on.", contract: C.b2bServices, fn: "closeMissed", fields: [agreement, delivery], args: (v) => [uint(v.agreement, "Agreement #"), uint(v.index, "Index")] },
  { title: "Terminate for cause", hint: "Ends the service agreement after a material breach.", contract: C.b2bServices, fn: "terminateForCause", evidence: "TERMINATION", files: true, danger: true, fields: [agreement, reason], args: (v, h) => [uint(v.agreement, "Agreement #"), h] },
];

/* ------------------------------------------------------------ workforce */

export const WORKER_ACTIONS: ContractAction[] = [
  { title: "Acknowledge a payment", hint: "Confirm you received a cash or wage payment.", contract: C.workforce, fn: "acknowledgePayment", evidence: "PAYMENT_RECEIPT", fields: [{ name: "payment", label: "Payment #", kind: "number" }, { name: "note", label: "Note", kind: "text", optional: true }], args: (v, h) => [uint(v.payment, "Payment #"), h] },
  { title: "Dispute a payment", hint: "You were not paid, or not the amount recorded.", contract: C.workforce, fn: "disputePayment", evidence: "PAYMENT_DISPUTE", danger: true, fields: [{ name: "payment", label: "Payment #", kind: "number" }, reason], args: (v, h) => [uint(v.payment, "Payment #"), h] },
  { title: "Confirm a new wallet", hint: "From the new wallet: confirms the wallet change HR started for you.", contract: C.workforce, fn: "confirmWalletChange", fields: [{ name: "worker", label: "Your staff code", kind: "text", hint: "As HR registered it" }, { name: "wallet", label: "New wallet", kind: "address" }], args: (v) => [short32(v.worker.trim()), addr(v.wallet)] },
];

const STAFF_PERMISSIONS = ["MANAGE_WORKERS", "RECORD_ATTENDANCE", "RECORD_PAYMENTS", "PAY_WAGES", "SITE_SAFETY", "DECLARE_RESERVES", "MANAGE_SITE", "RECORD_PRODUCTION", "SUBMIT_REPORTS", "MANAGE_HIRING", "DISPATCH_LOTS", "INSPECT_REPORTS", "AUTHORIZE_OVERTIME", "REGISTER_LOTS", "CLEAR_LOTS"] as const;
/** Permission names (comma separated) to the StaffLib bitmask. */
const permMask = (v: string) => list(v.toUpperCase()).reduce((m, p) => { const i = STAFF_PERMISSIONS.indexOf(p as (typeof STAFF_PERMISSIONS)[number]); if (i < 0) throw new Error(`Unknown permission: ${p}`); return m | (1 << i); }, 0);

export const HR_STAFF_ACTIONS: ContractAction[] = [
  { title: "Define a staff role", hint: "A company role and what it may do on-chain.", contract: C.workforce, fn: "defineRole", fields: [{ name: "role", label: "Role name", kind: "text", placeholder: "SHIFT_LEAD" }, { name: "perms", label: "Permissions", kind: "textarea", hint: `Comma separated: ${STAFF_PERMISSIONS.join(", ")}` }], args: (v) => [short32(v.role.trim().toUpperCase()), permMask(v.perms)] },
  { title: "Give a worker a staff role", hint: "Built-in (SITE_MANAGER, SUPERVISOR, PAYROLL_OFFICER, SAFETY_OFFICER, GEOLOGIST, LABOURER, SITE_HR, SITE_INSPECTOR) or one you defined. Empty removes it.", contract: C.workforce, fn: "assignRole", fields: [{ name: "worker", label: "Staff code", kind: "text" }, { name: "role", label: "Role", kind: "text", optional: true }, { name: "all", label: "On all sites", kind: "bool", defaultValue: "no" }], args: (v) => [short32(v.worker.trim()), v.role?.trim() ? short32(v.role.trim().toUpperCase()) : ("0x" + "0".repeat(64)), bool(v.all)] },
  { title: "Move a worker to a site", hint: "Reassigns a worker to another of your sites.", contract: C.workforce, fn: "assignSite", fields: [{ name: "worker", label: "Staff code", kind: "text" }, { name: "site", label: "Site #", kind: "number" }], args: (v) => [short32(v.worker.trim()), uint(v.site, "Site #")] },
];

export const HR_PAYROLL_ACTIONS: ContractAction[] = [
  { title: "Authorise overtime", hint: "Lets a worker be paid for work on rest days (emergency dewatering, repairs).", contract: C.payroll, fn: "authorizeOvertime", evidence: "OVERTIME_AUTHORISATION", fields: [{ name: "hire", label: "Hire #", kind: "number" }, { name: "days", label: "Days", kind: "text", placeholder: "2026-12-12, 2026-12-13", hint: "Dates, comma separated" }, reason], args: (v, h) => [uint(v.hire, "Hire #"), days(v.days), h] },
  { title: "Set a personal roster", hint: "A worker's own working days. At least one rest day.", contract: C.payroll, fn: "setRoster", fields: [{ name: "hire", label: "Hire #", kind: "number" }, { name: "days", label: "Working days", kind: "text", placeholder: "Mon, Tue, Wed, Thu, Fri", hint: "Empty = site standard" , optional: true }], args: (v) => { const names = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]; const mask = list(v.days ?? "").reduce((m, d) => { const i = names.indexOf(d.slice(0, 3).toLowerCase()); if (i < 0) throw new Error(`Unknown day: ${d}`); return m | (1 << i); }, 0); return [uint(v.hire, "Hire #"), mask]; } },
  { title: "Mark public holidays", hint: "Paid days off for every worker.", contract: C.payroll, fn: "setHolidays", fields: [{ name: "days", label: "Dates", kind: "text", placeholder: "2026-12-25, 2027-01-01" }, { name: "holiday", label: "Mark as holiday", kind: "bool" }], args: (v) => [days(v.days), bool(v.holiday)] },
];

/* --------------------------------------------- inspectors and auditors */

export const INSPECTOR_ACTIONS: ContractAction[] = [
  { title: "Decline an inspection", hint: "Conflict of interest or unable to attend: the lot is drawn again.", contract: C.inspections, fn: "declineInspection", evidence: "INSPECTION_DECLINE", fields: [lot, reason], args: (v, h) => [uint(v.lot, "Lot #"), h] },
];

export const ACCREDITOR_ACTIONS: ContractAction[] = [
  { title: "Suspend or restore an accreditation", hint: "A suspended firm cannot take or continue engagements under the scheme.", contract: C.audits, fn: "setAccreditationSuspended", evidence: "ACCREDITATION_DECISION", files: true, fields: [{ name: "firm", label: "Audit firm", kind: "org" }, { name: "scheme", label: "Scheme", kind: "select", options: AUDIT_SCHEMES }, { name: "suspended", label: "Suspended", kind: "bool" }, reason], args: (v, h) => [org(v.firm), id(v.scheme), bool(v.suspended), h] },
  { title: "Declare a conflict of interest", hint: "A conflicted firm cannot audit that company.", contract: C.audits, fn: "setConflict", evidence: "CONFLICT_OF_INTEREST", fields: [{ name: "firm", label: "Audit firm", kind: "org" }, { name: "company", label: "Company", kind: "org" }, { name: "conflicted", label: "Conflicted", kind: "bool" }, reason], args: (v, h) => [org(v.firm), org(v.company), bool(v.conflicted), h] },
  { title: "Lapse an overdue audit", hint: "Anyone may close an engagement whose fieldwork or review ran past its limit.", contract: C.audits, fn: "lapseAudit", fields: [{ name: "engagement", label: "Engagement #", kind: "number" }], args: (v) => [uint(v.engagement, "Engagement #")] },
];

export const AUDITOR_LOT_ACTIONS: ContractAction[] = [
  { title: "Record a lot audit", hint: "Your findings on one lot's chain of custody. A failed audit flags it.", contract: C.supplyChain, fn: "recordAudit", evidence: "LOT_AUDIT", files: true, fields: [lot, { name: "clean", label: "Passed", kind: "bool" }, { name: "findings", label: "Findings", kind: "textarea" }], args: (v, h) => [uint(v.lot, "Lot #"), h, bool(v.clean)] },
];

/* ---------------------------------------------------------------- admin */

const pausable = (name: string, contract: ContractAction["contract"]): ContractAction[] => [
  { title: `Pause ${name}`, hint: `Emergency stop: ${name} refuses state changes until unpaused.`, contract, fn: "pause", danger: true, fields: [], args: () => [] },
  { title: `Unpause ${name}`, hint: `Resumes ${name}.`, contract, fn: "unpause", fields: [], args: () => [] },
];

export const ADMIN_EMERGENCY: ContractAction[] = [...pausable("lot passports", C.passport), ...pausable("supply chain", C.supplyChain), ...pausable("marketplace", C.market), ...pausable("escrow", C.escrow), ...pausable("lot finance", C.lotFinance)];

export const ADMIN_PARAMETERS: ContractAction[] = [
  { title: "Escrow fee", hint: "Protocol fee on each sale and where it goes. At most the contract maximum.", contract: C.escrow, fn: "setFee", fields: [{ name: "fee", label: "Fee (%)", kind: "number" }, { name: "treasury", label: "Treasury wallet", kind: "address" }], args: (v) => [pctToBps(v.fee), addr(v.treasury)] },
  { title: "Dispute window", hint: "How long a buyer has to dispute after delivery.", contract: C.escrow, fn: "setDisputeWindow", fields: [{ name: "days", label: "Days", kind: "number" }], args: (v) => [Math.round(Number(v.days) * 86_400)] },
  { title: "Certificates required for sale", hint: "Certificate types a lot must hold before escrow releases.", contract: C.escrow, fn: "setRequiredCertTypes", fields: [{ name: "certs", label: "Certificate types", kind: "text", placeholder: "ICGLR_CERTIFICATE, ASSAY_CERTIFICATE", optional: true }], args: (v) => [certTypes(v.certs ?? "")] },
  { title: "Certificates required at customs", hint: "Certificate types customs requires before export release.", contract: C.supplyChain, fn: "setCustomsRequiredCerts", fields: [{ name: "certs", label: "Certificate types", kind: "text", placeholder: "ICGLR_CERTIFICATE, EXPORT_PERMIT, ROYALTY_RECEIPT", optional: true }], args: (v) => [certTypes(v.certs ?? "")] },
  { title: "Certificate type issuer", hint: "Which role may issue a certificate type.", contract: C.certificates, fn: "configureCertType", fields: [{ name: "cert", label: "Certificate type", kind: "text", placeholder: "ASSAY_CERTIFICATE" }, { name: "role", label: "Issuer role", kind: "role" }], args: (v) => [id(v.cert.trim().toUpperCase()), roleId(v.role as RoleName)] },
  { title: "Weight tolerances", hint: "Allowed weight change per handover and over the whole journey before a flag.", contract: C.supplyChain, fn: "setDefaultTolerances", fields: [{ name: "hop", label: "Per handover (%)", kind: "number" }, { name: "total", label: "Cumulative (%)", kind: "number" }], args: (v) => [pctToBps(v.hop), pctToBps(v.total)] },
  { title: "Mineral weight tolerance", hint: "Overrides the per-handover tolerance for one mineral (e.g. moisture in concentrate).", contract: C.supplyChain, fn: "setMineralTolerance", fields: [{ name: "mineral", label: "Mineral", kind: "mineral" }, { name: "pct", label: "Tolerance (%)", kind: "number" }], args: (v) => [mineralId(v.mineral as MineralName), pctToBps(v.pct)] },
  { title: "Grade discrepancy threshold", hint: "Gap between declared and measured grade that raises a flag.", contract: C.supplyChain, fn: "setGradeDiscrepancyThreshold", fields: [{ name: "pct", label: "Threshold (percentage points)", kind: "number" }], args: (v) => [pctToBps(v.pct)] },
  { title: "Require site validation", hint: "Only Green or Yellow validated sites may produce lots.", contract: C.sites, fn: "setValidationRequired", fields: [{ name: "on", label: "Required", kind: "bool" }], args: (v) => [bool(v.on)] },
  { title: "Safety policy", hint: "Grace period for safety measures and how recent a safety inspection must be.", contract: C.sites, fn: "setSafetyPolicy", fields: [{ name: "grace", label: "Grace period (days)", kind: "number" }, { name: "recheck", label: "Re-inspection valid for (days)", kind: "number" }], args: (v) => [Math.round(Number(v.grace) * 86_400), Math.round(Number(v.recheck) * 86_400)] },
  { title: "Inspection window", hint: "Time a drawn inspector has to complete an inspection.", contract: C.inspections, fn: "setInspectionWindow", fields: [{ name: "days", label: "Days", kind: "number" }], args: (v) => [Math.round(Number(v.days) * 86_400)] },
  { title: "Cash payment policy", hint: "Cash payments above the limit are flagged; payees must acknowledge within the window.", contract: C.workforce, fn: "setCashPolicy", fields: [{ name: "limit", label: "Cash limit (USD)", kind: "number" }, { name: "days", label: "Acknowledge within (days)", kind: "number" }], args: (v) => [usd6(v.limit), Math.round(Number(v.days) * 86_400)] },
  { title: "Tracker silence limit", hint: "A shipment whose tracker is silent longer than this is flagged.", contract: C.cargo, fn: "setMaxSilence", fields: [{ name: "hours", label: "Hours", kind: "number" }], args: (v) => [Math.round(Number(v.hours) * 3_600)] },
  { title: "Quote currency", hint: "Enable a local currency for prices, with its USD feed.", contract: C.currencies, fn: "setCurrency", fields: [{ name: "code", label: "ISO code", kind: "text", placeholder: "RWF" }, { name: "decimals", label: "Decimals", kind: "number", defaultValue: "0" }, { name: "feed", label: "USD feed address", kind: "address" }, { name: "hours", label: "Feed max age (hours)", kind: "number", defaultValue: "24" }, { name: "on", label: "Enabled", kind: "bool" }], args: (v) => [short32(v.code.trim().toUpperCase()), Number(v.decimals), addr(v.feed), Math.round(Number(v.hours) * 3_600), bool(v.on)] },
  { title: "Mineral price feed", hint: "Price feed for a mineral (USD per unit).", contract: C.priceOracle, fn: "setFeed", fields: [{ name: "mineral", label: "Mineral", kind: "mineral" }, { name: "feed", label: "Feed address", kind: "address" }, { name: "hours", label: "Max age (hours)", kind: "number", defaultValue: "24" }, { name: "unit", label: "Unit", kind: "select", options: [["KG", "Kilogram"], ["TONNE", "Tonne"], ["OZ", "Troy ounce"]] }], args: (v) => [mineralId(v.mineral as MineralName), addr(v.feed), Math.round(Number(v.hours) * 3_600), short32(v.unit)] },
  { title: "Licence reminder schedule", hint: "How many days before expiry licence holders get renewal notices.", contract: C.licences, fn: "setReminderThresholds", fields: [{ name: "before", label: "Days before expiry", kind: "text", placeholder: "90, 30, 7" }], args: (v) => [list(v.before).map((d) => Math.round(Number(d) * 86_400))] },
  { title: "Rate feed deviation limit", hint: "A posted rate further than this from the last one is refused.", contract: C.rateFeed, fn: "setMaxDeviation", fields: [{ name: "pct", label: "Max change (%)", kind: "number", hint: "0 = no limit" }], args: (v) => [pctToBps(v.pct)] },
];

export const ORACLE_ACTIONS: ContractAction[] = [
  { title: "Submit an oracle report on a lot", hint: "An independent oracle node checks a lot against its source record (e.g. ITSCI). A mismatch flags the lot.", contract: C.supplyChain, fn: "submitOracleReport", evidence: "ORACLE_REPORT", fields: [lot, { name: "matched", label: "Matches the source", kind: "bool" }, { name: "source", label: "Source and reference", kind: "textarea" }], args: (v, h) => [uint(v.lot, "Lot #"), h, bool(v.matched)] },
  { title: "Post an exchange rate", hint: "Oracle wallets post the USD rate, as an integer in the feed's decimals.", contract: C.rateFeed, fn: "postRate", fields: [{ name: "answer", label: "Rate (integer)", kind: "text", hint: "With 8 decimals, 1 USD = 100000000" }], args: (v) => [uint(v.answer, "Rate")] },
];
