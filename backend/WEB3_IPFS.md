# MineNet backend: Web3 + IPFS layer

How the Web2 API (`backend/api`) connects to the Base L2 contracts (`src/`, deployed in `deployments/`) and to
IPFS, and how each endpoint matches the contract ABIs.

## The model in one picture

```
 Browser (wagmi / viem)                 MineNet API (NestJS)                       IPFS              Base L2
 ─────────────────────                  ───────────────────                        ────              ───────
 1. upload file  ───────────────────▶  encrypt (AES-256-GCM, per-file key)  ──pin──▶ ciphertext CID
                                       manifest {files:[cid, sha256…]}      ──pin──▶ manifest CID (raw block)
                 ◀─── anchorHash ────  anchorHash = sha256(manifest) = CID digest
 2. POST /chain/tx/prepare ─────────▶  ABI-encode, simulate (custom errors)
                 ◀─── {to, data} ────
 3. wallet signs & sends  ─────────────────────────────────────────────────────────────────────────▶ registerLot(…, docsHash = anchorHash)
 4. POST /chain/tx/record {txHash} ─▶  decode receipt ◀───────────────────────────────────────────── events
                                       link: tokenId → lot, anchor → evidence, passport events → LotEvent
    (or the indexer does step 4 by itself)
```

Rules that follow from the deployment README and are enforced here:

- **The API never signs.** It prepares `{ to, data }`; the user's wallet signs. The API holds no private keys.
- **Only hashes go on-chain.** Every `bytes32 …Hash` argument (`docsHash`, `reportHash`, `evidenceHash`,
  `termsHash`, `reasonHash`, `podHash`, …) is an **evidence anchor**.
- **IPFS is public, so private files are encrypted before they are pinned.** Only ciphertext is pinned. Each
  file has its own data key, sealed with the KEK (`DOCUMENT_ENCRYPTION_KEY`) and stored in Postgres.

## Evidence anchors: why the bytes32 is the CID

An evidence bundle is a canonical JSON manifest (keys sorted, schema `minenet.evidence/v1`):

```json
{
  "schema": "minenet.evidence/v1",
  "kind": "LOT_REGISTRATION",
  "chainId": 84532,
  "visibility": "PRIVATE",
  "subject": { "lotId": "0xf3ee…", "tokenId": "12", "orgId": "0x…" },
  "files": [{ "docType": "AssayReport", "mimeType": "application/pdf", "size": 48211,
              "sha256": "0x…", "keccak256": "0x…", "cid": "bafkrei…", "encryption": "AES-256-GCM/envelope-v1" }],
  "dataFile": { "cid": "bafkrei…", "sha256": "0x…", "encryption": "AES-256-GCM/envelope-v1" },
  "createdAt": "2026-12-02T18:15:52.212Z",
  "nonce": "0x…"
}
```

The manifest is pinned as **one raw IPFS block**, so its CIDv1 is `raw + sha2-256(manifest)`. The 32-byte
digest is exactly what goes on-chain:

```
anchorHash (bytes32 on-chain) = sha256(manifest bytes) = digest inside "bafkrei…"
```

So anyone can verify a lot **from the chain alone**, without trusting MineNet:

1. read `docsHash` / `dataHash` from `LotPassport.getEvents(tokenId)`;
2. rebuild the CID (`0x01 0x55 0x12 0x20 ‖ digest`, base32), fetch it from any gateway, and check its sha256;
3. for each file in the manifest, fetch its CID and compare against `sha256` / `keccak256`. Private files are
   checked against the ciphertext CID. Whoever is given the file can check the plaintext hashes.

`GET /api/v1/evidence/resolve/:bytes32-or-cid` does all three, and it is public.

Private bundles never publish file names, and their structured `data` is encrypted into `dataFile`. Public
bundles (for example listing terms) carry `data` and names in clear.

Hashes created before this layer existed (keccak256 of one file) still resolve: `resolve` reports them under
`fileHashMatches`.

## Endpoints (all under `/api/v1`)

| Endpoint | What it does |
|---|---|
| `POST /documents/upload` (`visibility=PRIVATE\|PUBLIC`) | Pins to IPFS (encrypted unless PUBLIC). With `lotId` it also creates a `LOT_DOCUMENT` bundle, records `DOCUMENT_ADDED` with `dataHash = anchorHash`, and returns the `LotPassport.anchorDocument` call |
| `POST /documents/:id/pin` | Moves a pre-IPFS file (local disk) onto IPFS |
| `DELETE /documents/:id` | Refused if the file is in an anchored bundle. A private file is crypto-shredded (its key is destroyed) |
| `POST /evidence` | Bundle `documentIds` and/or `data`; returns `anchorHash`, `manifestCid`, `gatewayUrl` |
| `GET /evidence/resolve/:ref` *(public)* | bytes32 or CID → manifest from IPFS, hash check, on-chain status |
| `POST /evidence/:ref/confirm` `{txHash}` | Decodes the receipt; fails with 422 if the tx did not carry the anchor |
| `GET /evidence/:ref/files/:i` | Fetch file *i* from IPFS, verify it, decrypt it (access-checked and logged) |
| `GET /documents/:id/download` | Decrypt and download (access-checked and logged; `Cache-Control: no-store`) |
| `GET /documents/:id/preview` | What the file holds without downloading it: text excerpt (64 KB), first 50 table rows (CSV/TSV), JSON keys, image size, PDF version/pages/title, plus its organisation, lot, evidence anchors and a hash check |
| `GET /documents/:id/preview/content` | The file for in-browser display (PDF, PNG, JPEG, GIF, WebP, text; max 25 MB). Type is detected from the bytes; SVG/HTML are served as plain text; other types get 415 |
| `GET /documents/:id/access-log` | Who viewed, downloaded or was refused the file (owner organisation, ADMIN, REGULATOR, AUDITOR) |
| `GET /chain/config`, `/chain/abi/:c`, `/chain/functions/:c` *(public)* | Addresses, ABIs, write signatures |
| `GET /chain/ids?role=&mineral=&certType=&currency=&ref=` *(public)* | bytes32 ids exactly as Solidity computes them |
| `POST /chain/tx/prepare` | `{contract, functionName, args, from?}` → `{to, data}`. With `from` it simulates the call and returns the contract's custom error (e.g. `LotPassport__Unauthorized`) |
| `POST /chain/read` *(public)* | Any view function (`getLot`, `latestPrice`, …) |
| `POST /chain/tx/record` `{txHash}` | Decode and sync a mined tx now, instead of waiting for the indexer |
| `GET /chain/tx/:hash` *(public)* | Decode the call and events without storing them |
| `POST /chain/lots/:id/prepare-register` | Builds the `LOT_REGISTRATION` bundle and encodes `registerLot` (or `SiteOperations.registerLotAtSite`) from the DB in on-chain units |
| `GET /chain/lots/:id/passport` *(public)* | On-chain `getLot` + `getEvents` vs the DB (status, grams, custodian, hold, flags), each `dataHash` resolved to its evidence |
| `GET /chain/alignment` *(public)* | The endpoint → contract map below, checked live against the ABIs |
| `GET /chain/events`, `/chain/indexer`, `POST /chain/indexer/run` | Indexed events and indexer progress |

`args` accept JSON-friendly values: integers as strings, structs as objects or arrays. bytes32 shorthands are
`id:GOLD`, `role:MINER`, `str:RWF` and `ref:LOT-00101`.

## Who can open a file

IPFS is public, so privacy comes from encryption plus one gate: private files are encrypted before pinning and
only the API can decrypt them. `DocumentAccessService` (`src/modules/documents/document-access.service.ts`)
decides who gets through. It reads the user from the database on every check (not the token claims), so a
suspension or an organisation change applies at once.

| Who | Read (view, download, verify) | Manage (delete, re-pin) |
|---|---|---|
| Anyone signed in | `PUBLIC` files | — |
| ADMIN | everything | everything |
| REGULATOR, AUDITOR | everything | — (read-only) |
| The uploader | their files | their files |
| Members of the owning organisation | the organisation's files | the organisation's files |
| Lot participants (lot owner org; wallet is owner, custodian, inspector, transfer party, escrow buyer, accepted-offer buyer) | files attached to that lot | — |
| CUSTOMS | files attached to any lot | — |

- Lists (`GET /documents`, `GET /evidence`) only return what a download would allow.
- Uploads and `POST /evidence` are limited to the user's own organisation and lots, and a bundle can only include
  documents the user can read, so it can't leak another file's CID or hashes.
- Every check, allowed or refused, is written to `DocumentAccessLog` with the reason, user, roles, IP and user agent.
  The log has no foreign key, so it survives deletion.
- Refusals return 403.

**`AUTH_ENABLED` must be `true` outside local development.** With it off and no token, requests pass as
`auth-disabled` (still logged) so Swagger and the e2e suite keep working.

## Indexer and linking

`ChainSyncService` (`CHAIN_INDEXER_ENABLED=true`) polls `eth_getLogs` for all 23 contracts from `startBlock`.
`POST /chain/tx/record` runs the same logic for a single transaction. Both are idempotent: events are stored
uniquely by `(txHash, logIndex)`. Each event is linked back to the Web2 records:

| On-chain | Database effect |
|---|---|
| `LotPassport.LotRegistered(tokenId, lotId)` | `MineralLot.tokenId` set where `lotIdBytes32 = lotId`. New lots get `lotIdBytes32 = keccak256(lotCode)` |
| `MineSiteRegistry.SiteRegistered(siteId, …, siteRef)` | `MineSite.chainSiteId` set where `siteRefBytes32 = siteRef` |
| any event with a bytes32 equal to an `Evidence.anchorHash` | the bundle is marked anchored (tx, contract, function, event, block) |
| `LotPassport.PassportEventRecorded` | confirms the matching Web2 `LotEvent` (same `dataHash`: sets `txHash`/`blockNumber`), or imports it |

The public `https://sepolia.base.org` caps `eth_getLogs` at **200 blocks**. The indexer detects that and
shrinks its range, but catching up the ~430k blocks since the deployment takes about 2,000 calls. Use an
Alchemy, QuickNode or Infura URL in `BASE_RPC_URL` for real use.

## Does the backend match the contract ABI?

`GET /chain/alignment` and `src/modules/web3/chain/abi-alignment.spec.ts` check **every mapped call
signature and every hash argument** against `backend/api/chain/abi/*.json`. The result today: **0 broken calls**.

Summary: 9 endpoint groups are `aligned`, 23 are `partial` and 1 group is `web2-only`. "Partial" means the
contract call exists and the hashes now come from evidence bundles, but the backend lacks an on-chain id or
field that the client must currently supply. The most important gaps:

| Area | Gap | Suggested fix |
|---|---|---|
| Organizations | `orgIdBytes32` column exists but is never filled | Set `keccak256(rdbNumber)` on create, as lots do |
| Licences | No on-chain `licenceId` (uint256) column | Add `chainLicenceId`, link from `LicenceIssued` |
| Sites | No `concessionId`, elevation, or province/sector/cell/village. lat/lng are floats (the contract wants micro-degrees) | Add the Rwanda admin levels; use `degToMicro` |
| Marketplace | On-chain listings sell the **whole lot**; `Listing.quantityKg` can be partial. No `listingId` / `paymentToken` | Split first (`SupplyChain.splitLot`); add the ids |
| Offers / escrow | Accepting an offer creates a Web2 `LOCKED` escrow with no `orderId`; on-chain it needs a seller EIP-712 signature + `acceptOffer` | Add `chainOrderId`; drive escrow status from `OrderOpened/Settled/Refunded` |
| Shipments | API flags discrepancy > 1%; the contract tolerance is per mineral (default 2%) | Read `SupplyChain.toleranceOf(mineral)` |
| Processing / refinery | Batches use lot codes and tonnes; the contract consumes input tokenIds and mints outputs in grams | Store input/output tokenIds |
| Workforce | `Worker` has no `workerId` bytes32 / wallet; attendance is per worker-row (the contract takes one site-day) | Add `workerIdBytes32`, `wallet`; batch attendance per day |
| Role requests | The Web2 approval grants the role immediately | Wait for `RoleRequestApproved` |
| Rates | `/finance/rates` is static | Read `OracleRateFeed.latestRoundData` / `MineralPriceOracle.latestPrice` |

Status enums already match one for one: `LotStatus`, `ParticipantRole` ↔ `*_ROLE`, and the 17 passport
`EventType`s ↔ `LotEvent.eventType` names (`PASSPORT_EVENT_TYPES`).

**Convention fix:** currency codes and staff roles are **left-aligned `bytes32("RWF")`**, not keccak256. Roles,
minerals, cert types and lot/org refs are keccak256. `deployments/README.md` said otherwise and has been
corrected.

## Configuration

See `api/.env.example`. The key settings: `IPFS_PROVIDER` (`local` | `kubo` | `pinata`), `IPFS_GATEWAY_URL`,
`DOCUMENT_ENCRYPTION_KEY` (64 hex chars, required in production; **losing it loses every private file**),
`BASE_RPC_URL` and `CHAIN_INDEXER_*`.

After a redeploy, run `npm run chain:sync`: it copies `deployments/` into `backend/api/chain/`, so the Docker
image (build context `backend/api`) ships the ABIs. A unit test fails if the copy drifts.

## Limits

- **Pinata:** small manifests are expected to come back as the raw CID. If Pinata answers with a different CID,
  it is stored as `providerCid` and a warning is logged. Resolution then goes through the database rather than
  the chain-derived CID.
- **Pinata** was tested live (2026-12-05): uploads work and small manifests come back as the raw CID. The public
  `ipfs.io` / `dweb.link` gateways rate-limit (429); use `https://gateway.pinata.cloud` or a dedicated gateway.
- **Kubo** follows its documented HTTP API but was not run against a live node. The `local` provider, CID maths, encryption and Base Sepolia reads, simulation and indexing were tested.
- Content pinned publicly can't be recalled. Deleting a PRIVATE file destroys its key (crypto-shredding).
