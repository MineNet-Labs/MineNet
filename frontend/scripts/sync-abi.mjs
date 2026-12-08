// Copies the deployed contract ABIs and addresses from ../deployments into the
// frontend, so the app builds on its own (Vercel's root directory is frontend/).
//   npm run abi:sync
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, "../../deployments");
const out = path.resolve(here, "../src/lib/chain/abi");
// Every deployed contract that has an ABI (OracleRateFeed, SupplyChainExplorer etc. included).
const dep0 = JSON.parse(fs.readFileSync(path.join(src, "base-sepolia.json"), "utf8"));
const CONTRACTS = Object.keys(dep0.contracts).filter((c) => fs.existsSync(path.join(src, "abi", `${c}.json`)));
fs.mkdirSync(out, { recursive: true });
for (const c of CONTRACTS) fs.copyFileSync(path.join(src, "abi", `${c}.json`), path.join(out, `${c}.json`));
const dep = JSON.parse(fs.readFileSync(path.join(src, "base-sepolia.json"), "utf8"));
fs.writeFileSync(path.join(out, "deployment.json"), JSON.stringify({ chainId: dep.chainId, explorer: dep.explorer, startBlock: dep.startBlock, admin: dep.admin, contracts: dep.contracts }, null, 2) + "\n");
console.log(`Synced ${CONTRACTS.length} ABIs and addresses into ${path.relative(process.cwd(), out)}`);
