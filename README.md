# MineNet

Decentralised mineral supply chain and marketplace on Base. Every mineral lot gets a digital passport (ERC-721)
with an append-only history; documents stay off-chain and only their hashes go on-chain.

## Deployed: Base Sepolia (testnet)

All 23 contracts are live on **Base Sepolia** (chain id `84532`) and verified on
[BaseScan](https://sepolia.basescan.org/address/0x267A77858Ac95f8eBFEa5318b5A428fC3eD85c59). Deployed on 2026-12-01
from commit `3037cab`, starting at block `66136552`.

**Frontend and backend developers: start with [`deployments/`](deployments/README.md).** It has the addresses
(`deployments/base-sepolia.json`), the ABIs (`deployments/abi/`), code to call them, the units and id conventions,
and what the admin still has to set up before users can sign in.

| Contract | Address |
|---|---|
| `MineNetRegistry` | `0x267A77858Ac95f8eBFEa5318b5A428fC3eD85c59` |
| `LotPassport` | `0xB7bB2847CcDbe2E895FBA164aD9AA48Df0BDE2c9` |
| `CertificateRegistry` | `0x981dd026579114b620032d0fE82bb025e9F7E65C` |
| `SupplyChain` | `0x0A1Ee8C9F14EB76b6b0Dc08Ee611B6C1F2072B52` |
| `DeliveryManager` | `0xB1B315d3555b1ABc9636e404E6e82E1DD31197e0` |
| `EscrowManager` | `0xeBeee44aB3194Ec1B774E2be37ffEF115A84CE50` |
| `Marketplace` | `0x7ee3489516185473C8e1eC98A19f226e665fB2f8` |
| `CurrencyManager` | `0xb1B8f334F9d78ad46762FD75049B591d00a7386f` |
| `OracleRateFeed` | `0xBa2015719c163C17C5e02Ea3C21C0e50dC556437` |
| `MineralPriceOracle` | `0x9B0B7Ea5E9149DB9f381ae2c0E265AbE39De62Af` |
| `LicenceRegistry` | `0x7f550BbbA6CBD074c86Ea586FA1e612857E28b4D` |
| `MineSiteRegistry` | `0xc5F544e97A8cD63a19F6153961Eef66765fd310F` |
| `InspectionRegistry` | `0x2995598088702E4f827019C1796DEEa54F619ce0` |
| `AuditRegistry` | `0xEF5e70DDDDbaA55197F899BF02085C33879188e7` |
| `WorkforceManager` | `0xC3821FD40a2212D88aA1B5eaF21b9027B1938bd4` |
| `SiteOperations` | `0x407BAA253d1054340ec37FE4E1DB3b3989DbE331` |
| `PayrollEngine` | `0x13a0E6c1B7C22A986BDcf40A49D9B8AEBEEA23fD` |
| `LotTagRegistry` | `0x7ef2e9C369622Ff5df2D1543A7A33Fe9E0551643` |
| `CargoTracker` | `0xc2f879514bba4E4168C65114a5CeAEF85e66Ca5C` |
| `SupplyChainExplorer` | `0x6F4d18Bf68858a0059543A518Ed4fCA8A729F147` |
| `B2B` | `0x8909e16d24b600eF182De7b6800660b982016b74` |
| `B2BServices` | `0xC05C8DCca0ACB35C3277D3bE4CA4486106F94843` |
| `LotFinance` | `0xc383CD4423C0D08123ac6c976E78B57D2166186F` |

This is a testnet: the admin is a single wallet. Mainnet needs an external audit and a multisig as admin.

## Project layout

Contracts are grouped by domain. Each domain keeps its contracts at the top level, with `libraries/` (types,
events, errors and logic) and `interfaces/` beside them. Tests mirror the same folders. Each domain folder has its own `README.md` describing its contracts, flows and security notes.

| Folder | What it covers | Contracts |
|---|---|---|
| [`src/access/`](src/access/README.md) | Participants, roles, permissions (actions), licensing authorities, role requests | `MineNetRegistry` |
| [`src/compliance/`](src/compliance/README.md) | Licences and expiry reminders, concessions and mine sites (with location and ICGLR validation), certificates, independent inspections, audits | `LicenceRegistry`, `MineSiteRegistry`, `CertificateRegistry`, `InspectionRegistry`, `AuditRegistry` |
| [`src/traceability/`](src/traceability/README.md) | Lot passports, checkpoints and mass balance, shipments, QR tags and bag seals, GPS tracking, explorer | `LotPassport`, `SupplyChain`, `DeliveryManager`, `LotTagRegistry`, `CargoTracker`, `SupplyChainExplorer` |
| [`src/trade/`](src/trade/README.md) | Marketplace listings and buy requests, escrow, decentralised disputes | `Marketplace`, `EscrowManager` |
| [`src/b2b/`](src/b2b/README.md) | Recurring supply agreements and service agreements between companies | `B2B`, `B2BServices` |
| [`src/finance/`](src/finance/README.md) | Pricing currencies, FX feeds, mineral reference prices, loans secured on lots | `CurrencyManager`, `OracleRateFeed`, `MineralPriceOracle`, `LotFinance` |
| [`src/workforce/`](src/workforce/README.md) | Workers, staff roles, site seats, shift reports, hiring, lot registration and QC at the site, attendance and payroll | `WorkforceManager`, `SiteOperations`, `PayrollEngine` |

Other folders: [`deployments/`](deployments/README.md) (addresses and ABIs for apps), `script/` (deployment),
`frontend/` (Next.js app), `backend/`.

`B2BLogic` and `ServicesLogic` (in `src/b2b/libraries/`) are external libraries that keep `B2B` and
`B2BServices` under the 24 KB contract size limit; Foundry links them automatically in tests and scripts.

All contracts are documented with NatSpec (`/** */`).

## Foundry

**Foundry is a blazing fast, portable and modular toolkit for Ethereum application development written in Rust.**

Foundry consists of:

- **Forge**: Ethereum testing framework (like Truffle, Hardhat and DappTools).
- **Cast**: Swiss army knife for interacting with EVM smart contracts, sending transactions and getting chain data.
- **Anvil**: Local Ethereum node, akin to Ganache, Hardhat Network.
- **Chisel**: Fast, utilitarian, and verbose solidity REPL.

## Documentation

https://book.getfoundry.sh/

## Usage

### Build

```shell
$ forge build
```

### Test

```shell
$ forge test
```

### Format

```shell
$ forge fmt
```

### Gas Snapshots

```shell
$ forge snapshot
```

### Anvil

```shell
$ anvil
```

### Deploy

Put the settings in `.env` at the repo root (it is git-ignored; never commit it):

```shell
ADMIN_ADDRESS=0x...        # platform admin; a multisig on mainnet
TREASURY_ADDRESS=0x...     # receives marketplace fees; can differ from the admin
BASE_SEPOLIA_RPC_URL=https://...
BASESCAN_API_KEY=...
```

Keep the deployer key in an encrypted Foundry keystore (`cast wallet import deployer --interactive`), never in a file.

```shell
# rehearsal: nothing is sent
$ forge script script/Deploy.s.sol --rpc-url base_sepolia --account deployer --sender <deployer address>
# deploy and verify
$ forge script script/Deploy.s.sol --rpc-url base_sepolia --account deployer --sender <deployer address> --broadcast --verify --slow
# if it stops halfway (network error), continue instead of starting over
$ forge script script/Deploy.s.sol --rpc-url base_sepolia --account deployer --sender <deployer address> --broadcast --verify --slow --resume
```

- If the deployer **is** the admin, the script also wires the contracts together. Otherwise it prints the calls
  the admin must make.
- Variables already set in the terminal override `.env`. Clear any left over from a local run first
  (PowerShell: `Remove-Item Env:ADMIN_ADDRESS, Env:TREASURY_ADDRESS`).
- A full optimised build (`via_ir`) takes a long time. For quick test runs use `FOUNDRY_PROFILE=dev forge test`.
- After deploying, update [`deployments/`](deployments/README.md) with the new addresses and ABIs.

### Cast

```shell
$ cast <subcommand>
```

### Help

```shell
$ forge --help
$ anvil --help
$ cast --help
```
