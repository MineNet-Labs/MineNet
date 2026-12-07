// After `forge script script/UpgradeInspections.s.sol ... --broadcast`, records the new InspectionRegistry address
// and deployment block everywhere the app reads it:
//   deployments/base-sepolia.json, subgraph/networks.json, subgraph/subgraph.yaml, frontend ABIs/addresses and the
//   API's copy (backend/api/chain, checked by its abi-alignment test).
//
//   node script/apply-inspections-upgrade.mjs
//
// Reads broadcast/UpgradeInspections.s.sol/84532/run-latest.json (Foundry's record of the broadcast).
import { execSync } from "node:child_process";
import fs from "node:fs";

const run = JSON.parse(fs.readFileSync("broadcast/UpgradeInspections.s.sol/84532/run-latest.json", "utf8"));
const created = run.transactions.find((t) => t.transactionType === "CREATE" && t.contractName === "InspectionRegistry");
if (!created) throw new Error("No InspectionRegistry deployment in the latest broadcast.");
const receipt = run.receipts.find((r) => r.transactionHash === created.hash);
if (!receipt || receipt.status !== "0x1") throw new Error("The InspectionRegistry deployment did not succeed.");
const address = created.contractAddress;
const block = parseInt(receipt.blockNumber, 16);
const failed = run.receipts.filter((r) => r.status !== "0x1");
if (failed.length) throw new Error(`${failed.length} upgrade transaction(s) failed; fix and re-run the script first.`);

const dep = JSON.parse(fs.readFileSync("deployments/base-sepolia.json", "utf8"));
const old = dep.contracts.InspectionRegistry;
dep.contracts.InspectionRegistry = address;
fs.writeFileSync("deployments/base-sepolia.json", JSON.stringify(dep, null, 2) + "\n");

const net = JSON.parse(fs.readFileSync("subgraph/networks.json", "utf8"));
net["base-sepolia"].InspectionRegistry = { address, startBlock: block };
fs.writeFileSync("subgraph/networks.json", JSON.stringify(net, null, 2) + "\n");

let yaml = fs.readFileSync("subgraph/subgraph.yaml", "utf8");
const block0 = yaml.indexOf("    name: InspectionRegistry\n");
if (block0 < 0) throw new Error("InspectionRegistry data source not found in subgraph.yaml");
const head = yaml.slice(0, block0);
let tail = yaml.slice(block0);
tail = tail.replace(/address: "0x[0-9a-fA-F]{40}"/, `address: "${address}"`).replace(/startBlock: \d+/, `startBlock: ${block}`);
fs.writeFileSync("subgraph/subgraph.yaml", head + tail);

execSync("npm run abi:sync", { cwd: "frontend", stdio: "inherit" });
execSync("npm run chain:sync", { cwd: "backend/api", stdio: "inherit" });
console.log(`InspectionRegistry ${old} -> ${address} (block ${block}).`);
console.log("Next: cd subgraph && graph codegen && graph build && graph deploy mine-net (new version label).");
