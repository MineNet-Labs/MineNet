# MineNet Backend

Off-chain REST API, IPFS document store, Base L2 integration layer and PostgreSQL data layer for **MineNet** (Decentralized Mineral Supply Chain & Marketplace on Base L2).

> **Architecture boundary:** Only cryptographic hashes and opaque IDs go on-chain. Files live on **IPFS** (encrypted when private) and every on-chain `bytes32 …Hash` is an **evidence anchor**: the sha256 of a manifest pinned to IPFS, i.e. its CID. The API prepares transactions for the user's wallet but never signs, and it indexes contract events back into Postgres. Full design and the endpoint ↔ ABI alignment report: [`WEB3_IPFS.md`](WEB3_IPFS.md).

---

## Tech Stack
- **Framework:** NestJS v12 (TypeScript, ESM / `nodenext`)
- **Database & ORM:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- **Validation & Docs:** `class-validator`, `class-transformer`, Swagger / OpenAPI (`/docs`, `/docs-json`)
- **Security:** `helmet`, `@nestjs/throttler` (120 req/min), AES-256-GCM envelope encryption (per-file key wrapped by a KEK), global `PrismaExceptionFilter`, JWT + Multi-Role RBAC (`@Roles()`, `@Public()`)
- **Web3:** `viem`: ABI encoding / simulation / custom-error decoding against `deployments/`, event indexer, EIP-191 wallet sign-in
- **Storage:** IPFS via `local` (dev), Kubo HTTP RPC (self-hosted / Infura / Filebase) or Pinata; raw-block CIDv1 manifests anchor on-chain
- **Testing & CI:** Vitest + Supertest (unit + live Postgres E2E tests), multi-stage `Dockerfile`, `.github/workflows/backend.yml`

---

## Implemented Modules & Endpoints

Base prefix: `/api/v1` | Interactive Swagger UI: `http://localhost:4000/docs`

### 1. Health & System
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Liveness check & configured Base `chainId` (`@Public`) |

### 2. Organizations (`access`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/organizations` | Register an organization |
| `GET` | `/api/v1/organizations` | List organizations (`?status=&kind=&search=&page=&limit=`) |
| `GET` | `/api/v1/organizations/:id` | Get organization details, mine sites & counts |
| `PATCH` | `/api/v1/organizations/:id` | Update organization profile |
| `PATCH` | `/api/v1/organizations/:id/status` | Regulator validate/suspend (`REGULATOR`, `ADMIN`) |
| `POST` | `/api/v1/organizations/:id/renewal-request` | Submit a licence renewal request |
| `DELETE` | `/api/v1/organizations/:id` | Delete organization |
| `POST` / `GET` / `PATCH :id/decide` | `/api/v1/access/role-requests` | Public wallet/org onboarding role requests (`/register`; approval grants role to wallet user) |

### 3. Mining Sites, Shafts, Inspections & Site Reports (`compliance`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` / `GET` | `/api/v1/sites` | Create / list sites with computed `licenceState` (`Valid`/`Expiring`/`Expired`) & `canRegisterLots` (`?page=&limit=&search=`) |
| `GET` / `PATCH` / `DELETE` | `/api/v1/sites/:id` | Get (with shafts), update, or delete site |
| `POST` / `GET` | `/api/v1/sites/:siteId/shafts` | Add / list mine shafts at a site |
| `PATCH` / `DELETE` | `/api/v1/sites/shafts/:shaftId` | Update / delete shaft |
| `POST` / `GET` | `/api/v1/inspections` | Request inspection (appends passport event) / list (`?page=&limit=`) |
| `GET` | `/api/v1/inspections/:id` | Get inspection details |
| `PATCH` | `/api/v1/inspections/:id/assign` | Assign inspector (`REGULATOR`, `ADMIN`) |
| `PATCH` | `/api/v1/inspections/:id/result` | Submit assay result — updates lot status & grade + appends `INSPECTED` event (`INSPECTOR`, `ADMIN`) |
| `POST` / `GET` / `GET :id` / `PATCH :id/status` | `/api/v1/site-reports` | Periodic mine site compliance & production reports |
| `POST` / `GET` / `PATCH :id` | `/api/v1/compliance/facilities` | Monitored facilities & compliance ratings (`?page=&limit=&search=`) |
| `POST` / `GET` / `PATCH :id/complete` | `/api/v1/compliance/audits` | Schedule & complete facility audits (PASS/FAIL auto-updates facility rating) |
| `POST` / `GET` / `PATCH :id/decide` | `/api/v1/compliance/verifications` | Certificate & compliance document verification queue (`AUDITOR`, `REGULATOR`) |
| `POST` / `GET` / `POST :id/notes` / `PATCH :id/status` | `/api/v1/compliance/cases` | Compliance cases, audit notes & escalation/closure workflow |

### 4. Mineral Lots, Passport Events & Custody Transfers (`traceability`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/lots` | Register lot — **licence-gated** (requires `VALIDATED` org + `ACTIVE` unexpired site), auto-creates `REGISTERED` event (`MINER`, `ADMIN`) |
| `GET` | `/api/v1/lots` | List lots (`?organizationId=&siteId=&status=&mineralType=&search=&page=&limit=`) |
| `GET` / `PATCH` | `/api/v1/lots/:id` | Get lot with full passport timeline & documents / update metadata |
| `GET` / `POST` | `/api/v1/lots/:id/events` | Read or append immutable passport events |
| `PATCH` | `/api/v1/lots/:id/freeze` | Regulator freeze/unfreeze lot (`REGULATOR`, `ADMIN`) |
| `POST` | `/api/v1/lots/:id/split` | Split an `INSPECTED` lot into child lots with mass-balance check (`MINER`, `PROCESSOR`, `REFINERY`, `ADMIN`) |
| `POST` / `GET` / `GET :id` | `/api/v1/transfers` | Initiate / list / view transport & warehouse custody transfers |
| `PATCH` | `/api/v1/transfers/:id/confirm-receiver` | Confirm handover (updates custodian + appends passport event) |
| `PATCH` | `/api/v1/transfers/:id/complete` / `cancel` | Complete delivery or cancel transfer |

### 5. IPFS Document Store & Evidence Anchors (`documents`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/documents/upload` | `multipart/form-data`; pinned to **IPFS**, encrypted unless `visibility=PUBLIC`; returns `cid`, `sha256Hash`, `keccak256Hash`. With `lotId`: `LOT_DOCUMENT` evidence + `DOCUMENT_ADDED` event + the `anchorDocument` call to sign |
| `GET` | `/api/v1/documents` | List documents (`?organizationId=&lotId=&docType=&search=&page=&limit=`) |
| `GET` | `/api/v1/documents/:id` | Metadata, CID, gateway URL & hashes (never the key) |
| `GET` | `/api/v1/documents/:id/download` | Fetch from IPFS, verify, decrypt and stream |
| `POST` | `/api/v1/documents/:id/pin` | Move a pre-IPFS (local disk) document onto IPFS |
| `POST` | `/api/v1/documents/:id/verify` | Verify a `sha256Hash`, `keccak256Hash` or `cid` |
| `DELETE` | `/api/v1/documents/:id` | Refused for anchored evidence; private files are crypto-shredded |
| `POST` / `GET` / `GET :id` | `/api/v1/evidence` | Bundle documents and/or data into a manifest on IPFS → `anchorHash` (bytes32 for `docsHash`, `reportHash`, `termsHash`…) |
| `GET` | `/api/v1/evidence/resolve/:bytes32\|cid` | **Public verifier**: chain hash → manifest on IPFS → hash check → on-chain status (`@Public`) |
| `POST` | `/api/v1/evidence/:ref/confirm` | Confirm the wallet's tx carried the anchor |
| `GET` | `/api/v1/evidence/:ref/files/:i` | Fetch, verify and decrypt a file of the bundle |

### 5b. Base L2 Chain Layer (`web3`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/chain/config`, `/abi/:contract`, `/functions/:contract`, `/ids` | Addresses, ABIs, signatures, bytes32 id helpers (`@Public`) |
| `GET` | `/api/v1/chain/alignment` | Backend endpoint → contract function map, checked live against the ABIs (`@Public`) |
| `POST` | `/api/v1/chain/tx/prepare` | ABI-encode a write for the user's wallet; with `from`, simulate and decode custom errors |
| `POST` | `/api/v1/chain/read` | Call any view function (`@Public`) |
| `POST` | `/api/v1/chain/tx/record`, `GET /tx/:hash` | Decode a mined tx; record syncs tokenIds, site ids, evidence anchors & passport events |
| `POST` | `/api/v1/chain/lots/:id/prepare-register` | Evidence bundle + `registerLot` calldata built from the DB in on-chain units |
| `GET` | `/api/v1/chain/lots/:id/passport` | On-chain passport vs database with each `dataHash` resolved to IPFS evidence (`@Public`) |
| `GET` / `POST` | `/api/v1/chain/events`, `/indexer`, `/indexer/run` | Indexed events & indexer cursor (`CHAIN_INDEXER_ENABLED=true` to poll) |

### 6. Marketplace, Offers & Escrow (`trade`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` / `GET` / `PATCH :id/cancel` | `/api/v1/marketplace/listings` | List verified (`INSPECTED`, unfrozen) lots, browse, or cancel |
| `POST` / `GET` / `GET :id` | `/api/v1/marketplace/requests` | Buyer sourcing requests |
| `POST` / `GET` / `GET :id` | `/api/v1/marketplace/offers` | Submit & list offers with negotiation history |
| `POST` | `/api/v1/marketplace/offers/:id/counter` | Counter-offer with updated price/quantity & note |
| `PATCH` | `/api/v1/marketplace/offers/:id/accept` / `reject` | Accepting marks listing `SOLD`, auto-creates `LOCKED` `Escrow`, and appends `SOLD` + `ESCROW_LOCKED` events |
| `POST` / `GET` / `GET :id` | `/api/v1/escrows` | Record / list (`?page=&limit=`) / view escrow payments |
| `PATCH` | `/api/v1/escrows/:id/release` / `refund` | Release (with optional `lienRepaid`) or refund escrow |
| `POST` / `GET` / `PATCH :id/sign` / `dispute` | `/api/v1/trade/contracts` | Commercial mineral contracts with dual seller/buyer signature & dispute workflow |
| `POST` / `GET` / `POST :id/deliveries` | `/api/v1/trade/orders` | Trade fulfillment orders & partial/full delivery tracking |
| `POST` / `GET` / `PATCH :id/record` | `/api/v1/trade/payments` | Milestone payment obligations (Deposit / Delivery / Final) & reconciliation |

### 7. Insurance, Financing & Reference Rates (`finance`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` / `GET` / `GET :id` | `/api/v1/insurance/policies` | Request & list policies (`?insurerCode=` for Insurer portal) |
| `PATCH` | `/api/v1/insurance/policies/:id/quote` / `activate` / `decline` | Insurer quote, activate (appends `INSURED`), or decline (`INSURER`, `ADMIN`) |
| `POST` / `GET` | `/api/v1/insurance/claims` | File & list claims against active policies |
| `PATCH` | `/api/v1/insurance/claims/:id/decide` | Approve or reject claim (`INSURER`, `ADMIN`) |
| `GET` | `/api/v1/insurance/clients` & `/risk` | Insurer client portfolio exposure, loss ratio % & flagged lots |
| `POST` / `GET` / `GET :id` | `/api/v1/financing/loans` | Request lot-backed loans (**blocks double-pledging** with `409`) |
| `PATCH` | `/api/v1/financing/loans/:id/approve` / `repay` / `decline` | Approve (`FINANCED`), repay (`LIEN_RELEASED`), or decline (`FINANCIER`, `ADMIN`) |
| `GET` | `/api/v1/finance/rates` & `/price-guidance` | FX rates (`USD`/`RWF`) and grade-adjusted mineral price bands (`@Public`) |

### 8. Supply Chain Portal (`supply`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` / `GET` / `GET :id` / `PATCH :id/status` | `/api/v1/supply/shipments` | Shipments & history; auto-flags `DISCREPANCY` if `receivedKg` differs > 1% (`?page=&limit=&search=`) |
| `POST` / `GET` / `PATCH :id` | `/api/v1/supply/inventory` | Warehouse stock lots + per-warehouse capacity utilization |
| `POST` / `GET` / `PATCH :id` | `/api/v1/supply/processing` | Processing batches with mass-balance check (`outputT <= inputT`, `?page=&limit=`) |
| `POST` / `GET` / `PATCH :id` | `/api/v1/supply/refinery` | Refinery stages (`INTAKE → REFINING → QUALITY_TESTING → REFINED`) & purity (`?page=&limit=`) |
| `POST` / `GET` / `GET :id` / `PATCH :id` | `/api/v1/supply/exports` | Customs export declarations: auto RMB royalty (6% Gold / 4% 3T), 6-doc checklist & royalty gate (`?page=&limit=`) |
| `POST` / `GET` / `PATCH :id/status` | `/api/v1/supply/schedules` | Recurring Weekly/Monthly/Quarterly report schedules |
| `GET` | `/api/v1/supply/activity` | Recent Supply Chain activity feed (`?area=&page=&limit=`) |

### 9. Workforce, Operations, Approvals, Reports, Notifications, Support & B2B
| Area | Endpoints | Highlights |
|---|---|---|
| **Workforce** | `/api/v1/workforce/workers`, `/attendance`, `/leave`, `/payroll`, `/extractions`, `/incidents` | Full HR & mine ops CRUD + pagination on `workers` & `extractions` |
| **HR Staffing** | `/api/v1/workforce/staffing-requests` | Auto-calculates 26-day `monthlyBudgetRwf` (mirrors `SiteOperations.sol`) |
| **Payroll Wallet** | `/api/v1/workforce/payroll-wallet/:orgId` | RWF payroll wallet balance, auto-pay/payDay settings, and funding deposits (`/fund`) |
| **Approvals** | `GET /api/v1/workforce/approvals` | Unified pending approvals queue (leave + extractions + staffing requests) |
| **Notifications** | `/api/v1/notifications`, `PATCH /:id/read`, `PATCH /read-all` | Audience-scoped (`miner`, `insurer:isange`, etc.) |
| **Reports** | `GET /api/v1/reports/summary`, `/lots.csv`, `/anomalies` | Dashboard KPIs, CSV lot export, real-time compliance/operational anomaly flags |
| **Support** | `/api/v1/support/tickets` | Miner & Insurer portal support tickets |
| **B2B** | `/api/v1/b2b/agreements` | Supply & service agreements lifecycle |

### 10. Multi-Role Auth & Team Invites (`auth`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/register`, `/login` | Email/password registration & JWT login (`@Public`) |
| `POST` | `/api/v1/auth/wallet/nonce`, `/wallet/verify` | EVM wallet sign-in via `viem` (`@Public`) |
| `GET` | `/api/v1/auth/me` | Current user profile |
| `GET` / `PATCH` | `/api/v1/auth/users`, `/users/:id/roles` | List users & update multi-roles (`ParticipantRole[]`) + company `staffRoles` (`ADMIN`, `REGULATOR`) |
| `POST` / `GET` / `POST :token/accept` | `/api/v1/auth/invites` | Team invite workflow matching `/invite/[token]` |

### 11. Advisory AI Layer (`ai`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/ai/search` | Natural-language lot search (parses mineral, kg/t, grade %, verified) |
| `GET` | `/api/v1/ai/lots/:id/summary` | Plain-language buyer summary of a lot's full passport history |
| `GET` | `/api/v1/ai/lots/:id/compliance-assistant` | Actionable checklist of what a lot still needs before listing |
| `GET` | `/api/v1/ai/auditor/risk-ranking` | Explainable 0–100 risk ranking across all lots for auditors |

---

## Pagination Format
All paginated list endpoints accept optional `?page=1&limit=6` (and `?search=` where supported).
- **With `page` or `limit`:** returns `{ data: [...], pager: { page, pages, limit, from, to, total } }` — matches `frontend/src/components/ui/Pagination.tsx` 1:1.
- **Without `page`/`limit`:** returns the full filtered array.

## Multi-Role RBAC & Dev Testing Mode
- **`AUTH_ENABLED=false`** *(default for local dev)*: All endpoints remain open in Swagger without requiring a JWT. You can still test role enforcement anytime by sending header `x-dev-roles: MINER` (gets `403` on regulator/insurer/financier routes) or `x-dev-roles: MINER,REGULATOR`.
- **`AUTH_ENABLED=true`** *(production)*: Enforces Bearer JWT + `@Roles(...)` globally, leaving only `@Public()` endpoints open.

---

## Quick Start (Local Development)

1. Copy env template and set your PostgreSQL `DATABASE_URL`:
   ```powershell
   cd backend/api
   Copy-Item .env.example .env
   ```
   *(Optional: run `docker compose up -d` inside `backend/` if you want Docker Postgres + Redis.)*

2. Install dependencies, run migrations, and seed sample data:
   ```powershell
   npm install --legacy-peer-deps
   npx prisma migrate dev
   npx prisma generate
   npm run seed
   ```

3. Start the API:
   ```powershell
   npm run start:dev
   ```
   - API: `http://localhost:4000/api/v1`
   - Swagger UI: `http://localhost:4000/docs`
   - Prisma Studio: `npx prisma studio`

4. After a contract redeploy, sync the ABIs the API ships with:
   ```powershell
   npm run chain:sync
   ```

5. Run build & tests:
   ```powershell
   npm run build
   npm test
   npm run test:e2e
   ```
