# Deployments

Everything an app or backend needs to talk to the MineNet contracts, without building them.

| File | What it is |
|---|---|
| [`base-sepolia.json`](base-sepolia.json) | Network, contract addresses, admin, treasury and the block to start indexing from |
| [`abi/<Contract>.json`](abi/) | The ABI of each deployed contract (plain JSON array) |

## Base Sepolia (testnet)

| | |
|---|---|
| Chain id | `84532` |
| Public RPC | `https://sepolia.base.org` (use your own Alchemy / Infura / QuickNode URL in production) |
| Explorer | https://sepolia.basescan.org |
| Deployed | 2026-12-01, from commit `3037cab`, starting at block `66136552` |
| Admin | `0xa4EAa3a90E6aaa6AB8dabA4a4dd150fddf663569` |
| Treasury (marketplace fees) | `0x5D402cFFf8aaF3841023f65c364C1998d0CDCC3e` |

Every contract is verified on BaseScan, so its source and a "Read / Write contract" tab are available on the
explorer page.

| Contract | Address | Used for |
|---|---|---|
| `MineNetRegistry` | [`0x267A77858Ac95f8eBFEa5318b5A428fC3eD85c59`](https://sepolia.basescan.org/address/0x267A77858Ac95f8eBFEa5318b5A428fC3eD85c59) | Accounts, organisations, roles, permissions, role requests |
| `LotPassport` | [`0xB7bB2847CcDbe2E895FBA164aD9AA48Df0BDE2c9`](https://sepolia.basescan.org/address/0xB7bB2847CcDbe2E895FBA164aD9AA48Df0BDE2c9) | Mineral lots (ERC-721), custody, flags, history |
| `CertificateRegistry` | [`0x981dd026579114b620032d0fE82bb025e9F7E65C`](https://sepolia.basescan.org/address/0x981dd026579114b620032d0fE82bb025e9F7E65C) | Certificates per lot (ICGLR, export permit, royalty receipt, assay) |
| `SupplyChain` | [`0x0A1Ee8C9F14EB76b6b0Dc08Ee611B6C1F2072B52`](https://sepolia.basescan.org/address/0x0A1Ee8C9F14EB76b6b0Dc08Ee611B6C1F2072B52) | Checkpoints, weights, customs, lot splitting |
| `DeliveryManager` | [`0xB1B315d3555b1ABc9636e404E6e82E1DD31197e0`](https://sepolia.basescan.org/address/0xB1B315d3555b1ABc9636e404E6e82E1DD31197e0) | Shipments and two-party handovers |
| `EscrowManager` | [`0xeBeee44aB3194Ec1B774E2be37ffEF115A84CE50`](https://sepolia.basescan.org/address/0xeBeee44aB3194Ec1B774E2be37ffEF115A84CE50) | Sale escrow and disputes |
| `Marketplace` | [`0x7ee3489516185473C8e1eC98A19f226e665fB2f8`](https://sepolia.basescan.org/address/0x7ee3489516185473C8e1eC98A19f226e665fB2f8) | Listings, buy requests, signed offers |
| `CurrencyManager` | [`0xb1B8f334F9d78ad46762FD75049B591d00a7386f`](https://sepolia.basescan.org/address/0xb1B8f334F9d78ad46762FD75049B591d00a7386f) | Pricing currencies and settlement tokens |
| `OracleRateFeed` | [`0xBa2015719c163C17C5e02Ea3C21C0e50dC556437`](https://sepolia.basescan.org/address/0xBa2015719c163C17C5e02Ea3C21C0e50dC556437) | RWF / USD rate pushed by oracles |
| `MineralPriceOracle` | [`0x9B0B7Ea5E9149DB9f381ae2c0E265AbE39De62Af`](https://sepolia.basescan.org/address/0x9B0B7Ea5E9149DB9f381ae2c0E265AbE39De62Af) | Mineral reference prices |
| `LicenceRegistry` | [`0x7f550BbbA6CBD074c86Ea586FA1e612857E28b4D`](https://sepolia.basescan.org/address/0x7f550BbbA6CBD074c86Ea586FA1e612857E28b4D) | Licences and expiry reminders |
| `MineSiteRegistry` | [`0xc5F544e97A8cD63a19F6153961Eef66765fd310F`](https://sepolia.basescan.org/address/0xc5F544e97A8cD63a19F6153961Eef66765fd310F) | Concessions, sites, extraction, ICGLR site validation |
| `InspectionRegistry` | [`0x2995598088702E4f827019C1796DEEa54F619ce0`](https://sepolia.basescan.org/address/0x2995598088702E4f827019C1796DEEa54F619ce0) | Independent inspections and inspector assignment |
| `AuditRegistry` | [`0xEF5e70DDDDbaA55197F899BF02085C33879188e7`](https://sepolia.basescan.org/address/0xEF5e70DDDDbaA55197F899BF02085C33879188e7) | Accredited auditors and audits |
| `WorkforceManager` | [`0xC3821FD40a2212D88aA1B5eaF21b9027B1938bd4`](https://sepolia.basescan.org/address/0xC3821FD40a2212D88aA1B5eaF21b9027B1938bd4) | Workers, staff roles, payments |
| `SiteOperations` | [`0x407BAA253d1054340ec37FE4E1DB3b3989DbE331`](https://sepolia.basescan.org/address/0x407BAA253d1054340ec37FE4E1DB3b3989DbE331) | Site seats, shift reports, hiring, lot registration and QC at the site |
| `PayrollEngine` | [`0x13a0E6c1B7C22A986BDcf40A49D9B8AEBEEA23fD`](https://sepolia.basescan.org/address/0x13a0E6c1B7C22A986BDcf40A49D9B8AEBEEA23fD) | Attendance, leave and pay runs |
| `LotTagRegistry` | [`0x7ef2e9C369622Ff5df2D1543A7A33Fe9E0551643`](https://sepolia.basescan.org/address/0x7ef2e9C369622Ff5df2D1543A7A33Fe9E0551643) | QR tags and bag seals |
| `CargoTracker` | [`0xc2f879514bba4E4168C65114a5CeAEF85e66Ca5C`](https://sepolia.basescan.org/address/0xc2f879514bba4E4168C65114a5CeAEF85e66Ca5C) | GPS trackers on shipments |
| `SupplyChainExplorer` | [`0x6F4d18Bf68858a0059543A518Ed4fCA8A729F147`](https://sepolia.basescan.org/address/0x6F4d18Bf68858a0059543A518Ed4fCA8A729F147) | Read-only: a lot's timeline, summary and provenance in one call |
| `B2B` | [`0x8909e16d24b600eF182De7b6800660b982016b74`](https://sepolia.basescan.org/address/0x8909e16d24b600eF182De7b6800660b982016b74) | Recurring supply agreements |
| `B2BServices` | [`0xC05C8DCca0ACB35C3277D3bE4CA4486106F94843`](https://sepolia.basescan.org/address/0xC05C8DCca0ACB35C3277D3bE4CA4486106F94843) | Service agreements (haulage, storage, inspection, toll processing) |
| `LotFinance` | [`0xc383CD4423C0D08123ac6c976E78B57D2166186F`](https://sepolia.basescan.org/address/0xc383CD4423C0D08123ac6c976E78B57D2166186F) | Loans secured on lots and insurance cover |

Linked libraries (no need to call them): `B2BLogic` `0x18E06f0544F6949438Aa9D93A9094BF97A1BfCc8`,
`ServicesLogic` `0xC419543AD01dEB40Db702B8134B6B8639C4958DF`.

## Using it from an app

Load the addresses from `base-sepolia.json` and the ABI from `abi/`; don't paste addresses into code. The
example uses [viem](https://viem.sh); ethers v6 works the same way with `new Contract(address, abi, provider)`.

```ts
import { createPublicClient, http, keccak256, toHex } from "viem";
import { baseSepolia } from "viem/chains";
import deployment from "./deployments/base-sepolia.json";
import passportAbi from "./deployments/abi/LotPassport.json";

const client = createPublicClient({ chain: baseSepolia, transport: http(process.env.BASE_SEPOLIA_RPC_URL) });
const passport = { address: deployment.contracts.LotPassport as `0x${string}`, abi: passportAbi };

const lot = await client.readContract({ ...passport, functionName: "getLot", args: [1n] });
```

Writes are signed by the user's own wallet in the browser (wagmi `useWriteContract`, RainbowKit). A backend
should only read and index: it never holds users' keys.

## Conventions

- **Identifiers are `bytes32`.** Roles, actions, mineral types and certificate types are `keccak256` of a fixed
  string, e.g. `keccak256(toHex("MINER_ROLE"))`, `keccak256(toHex("CASSITERITE"))`,
  `keccak256(toHex("ICGLR_CERTIFICATE"))`. Currency codes and staff role ids are **left-aligned strings**,
  e.g. `stringToHex("RWF", { size: 32 })` (Solidity `bytes32("RWF")`). Organisation ids and lot ids are
  `bytes32` chosen by the app (the backend uses `keccak256` of the lot code). `GET /api/v1/chain/ids` returns
  any of these.
- **Documents stay off-chain, on IPFS.** The backend pins each file to IPFS (encrypted when private) and
  bundles files into an evidence manifest pinned as one raw block. The manifest's sha256 is the `bytes32` you send
  as `docsHash`, `evidenceHash`, `reportHash` and so on. That digest *is* the manifest's CIDv1, so anyone can
  go from the chain value to the files and check every hash. See [`backend/WEB3_IPFS.md`](../backend/WEB3_IPFS.md).
- **Units.** Quantities are in grams (`uint128`), grades and percentages in basis points (`6500` = 65.00 %),
  times are Unix seconds, coordinates are micro-degrees. Token amounts use the token's own decimals.
- **Errors** are custom errors named `Contract__Reason` and are in the ABIs, so viem / ethers decode them
  (e.g. `InspectionRegistry__NotClearedAtSite`). Show the name to the user rather than a generic failure.
- **Indexing.** Every state change emits an event. Index from `startBlock` (`66136552`) rather than block 0.
  `SupplyChainExplorer` gives a lot's full timeline in one read for pages that don't need an indexer.

## Before anyone can use it

The contracts are deployed and wired to each other, but there are no participants yet. The admin
(`0xa4EA…3569`) has to:

1. **Onboard the authorities** with `MineNetRegistry.onboard(account, role, orgId, licenceHash, licenceExpiry)`:
   at least one RMB regulator account (`REGULATOR_ROLE`), and the inspectorate and customs accounts.
2. **Name who approves each role** with `setRoleAuthority(role, authorityOrg)`, so companies can apply with
   `requestRole` and the right authority approves them (`approveRoleRequest`).
3. **Production hardening** (as the deploy script printed): `supplyChain.setCustomsAuthority`,
   `inspections.setVrfConfig` with a Chainlink VRF v2.5 subscription, `setRoleAuthority` for financiers and
   insurers, and `setOrgPayout` per company.

After that, a regulator issues the mining licence, grants the concession and **validates the site**
(`MineSiteRegistry.validateSite`, Green or Yellow): validation is switched on, so an unvalidated site cannot
produce or register lots.

## Redeploying

See the main [README](../README.md#deploy). After a new deployment, regenerate these files from
`broadcast/Deploy.s.sol/<chainId>/run-latest.json` and `out/`, and bump the frontend and backend config (`cd backend/api && npm run chain:sync`).
