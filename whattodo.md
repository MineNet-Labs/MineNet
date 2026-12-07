# MINENET — Web3 & Blockchain Workstream

> My task list for the blockchain side of the MINENET backend, pulled from the *MINENET Backend Development Guide*.
> MINENET is a decentralised mineral supply-chain platform and marketplace. Each mineral lot gets a **digital passport**: an **ERC-721 token on Base**, plus an append-only history of signed events. Documents stay **encrypted off-chain**, and only their **hashes** go on-chain.

The guide calls its schema, routes and build order **proposals**. Anything below marked *(suggested)* is my own breakdown, not text from the guide. Confirm both with the team before building.

---

## 1. What I own

| Module (from the guide) | Scope |
|---|---|
| **Wallet integration** (part of Auth) | Linking wallets and verifying signatures |
| **Blockchain & digital passport** | Base network integration, ERC-721 minting, event anchoring, tracking transaction status |
| **Signed attestations** (shared with Inspection and Custody) | Inspector attestations, sender/receiver custody confirmations |
| **Oracle verification** | Signed oracle reports, detecting mismatches, verification history |
| **Document hashing** (shared with Document mgmt) | Making the cryptographic hashes that get anchored on-chain |

Out of scope unless the team decides otherwise: AI services, marketplace search, and fiat escrow. The guide has not yet said whether escrow is on-chain (see §9).

---

## 2. Rules I must not break

These come from the guide's business rules and security sections.

- [ ] **Lot IDs are internal and never change.** Token IDs are stored as a separate reference.
- [ ] **No document content on-chain.** Only hashes and event references.
- [ ] **The passport history is append-only.** A correction is a new event that points to the event it corrects.
- [ ] **A pending or failed transaction is never shown as a confirmed passport event.**
- [ ] **AI never signs, approves or attests.** Only verified people, authorised devices or oracle nodes sign.
- [ ] **Check every signature and the signer's authorisation** before accepting an attestation.
- [ ] **Private keys are never stored in plaintext.** Signing keys and wallet connections must be protected.
- [ ] **Use idempotency keys** for minting, event submission and any other operation that might be retried.
- [ ] **Submit transactions asynchronously** and expose `pending`, `confirmed` and `failed` states.
- [ ] **Handle reorgs, delayed confirmations, failed transactions and duplicate callbacks** safely.
- [ ] **Oracle mismatches** raise a fraud or discrepancy flag, which a person reviews.

---

## 3. Tasks

### Phase 0: Design decisions (do first)
The guide lists these as stakeholder decisions under "Blockchain design" and "Identity and signatures".
- [ ] Confirm the **Base network** choice, and plan for testnet first (Base Sepolia) *(suggested)*.
- [ ] Decide who owns the **ERC-721 contract**: the admin/owner key, roles allowed to mint, and whether it is upgradeable.
- [ ] Decide the **metadata strategy**: what is public in `tokenURI` and what stays private.
- [ ] Decide the **event-anchoring model**: one transaction per event, or batched/Merkle-root anchoring *(suggested option)*.
- [ ] Set **finality rules**: how many confirmations count as `confirmed`.
- [ ] Agree how **users, organisations, devices and oracle nodes are verified** and how attestations are signed. EIP-712 typed data is a good fit *(suggested)*.
- [ ] Decide who **holds the token**: a platform custodial wallet or the miner's wallet. Remember that ownership and custody are tracked separately.

### Phase 1: Wallet linking & signature verification
- [ ] Wallet linking flow: issue a nonce challenge, the user signs it, the server verifies, then the wallet is bound to the user (SIWE / EIP-4361 *(suggested)*).
- [ ] Verify signatures server-side (ECDSA recover; EIP-1271 for smart-contract wallets *(suggested)*).
- [ ] Map a wallet to a user, organisation and role, so that a signature is accepted only from an **authorised signer for that org and action**.
- [ ] Protect against replay attacks: nonces, expiry, and chain ID in the signed payload *(suggested)*.

### Phase 2: Smart contract (ERC-721 Lot Passport)
- [ ] Write the `LotPassport` ERC-721 contract: mint one token per mineral lot.
- [ ] Add an event-anchoring function or event that records `(tokenId, eventType, eventHash/docHash, ref)` on-chain.
- [ ] Add access control so only authorised platform roles can mint or anchor.
- [ ] Unit tests: minting, anchoring, access control, duplicate prevention (Foundry or Hardhat *(suggested)*).
- [ ] Deploy to testnet and verify the contract source.

### Phase 3: Minting service (lot registration → token)
Guide flow 2, steps 11–14.
- [ ] After a lot is created (with organisation and RMB licence checks passing), queue a **mint job**.
- [ ] Save to `lot_tokens`: `token_id`, `contract_address`, `chain/network`, `mint_tx_hash`, `status`.
- [ ] Make minting idempotent: one lot can only ever produce one token.
- [ ] Hash supporting documents and anchor the hashes plus lot event references on-chain.

### Phase 4: Transaction pipeline
- [ ] **Outbox/queue pattern**: write the DB state change and the outbox row in one transaction, then a worker submits it on-chain.
- [ ] Transaction state machine: `queued → submitted → pending → confirmed | failed`.
- [ ] Manage nonces and gas, with retries that can't create duplicates.
- [ ] Confirmation listener or indexer that watches receipts and contract events.
- [ ] **Reorg handling**: if a block reorganises, move the event back to `pending` and re-check it.
- [ ] Deduplicate callbacks and webhooks.
- [ ] Keep signing keys in a KMS/HSM or secrets manager, never in plaintext *(suggested implementation)*.

### Phase 5: Passport events & timeline
- [ ] `lot_events` table: append-only, holding references to signed evidence and the on-chain transaction.
- [ ] Event types: registration, inspection, custody transfer, processing, customs, oracle result, correction *(based on the flows)*.
- [ ] Build `GET /api/v1/lots/{id}/passport` to return the timeline with each event's on-chain status. Pending events are labelled as pending.

### Phase 6: Signed attestations
- [ ] **Inspection attestation** (flow 3, step 18): the inspector signs with an authorised identity or wallet. Verify the signature, then anchor it.
- [ ] **Custody transfer** (flow 4): the sender's and receiver's confirmations are signed separately and stored in `transfer_confirmations`. The transfer finalises **only when both are valid**, then a signed custody event is recorded.
- [ ] Ownership-transfer events are separate from custody-transfer events.

### Phase 7: Oracle verification
Guide flow 7, steps 47–49.
- [ ] Register oracle nodes and their signing keys.
- [ ] `POST /api/v1/oracle/reports`: accept a signed report, verify the signature and that the node is authorised.
- [ ] Compare on-chain events with approved off-chain sources.
- [ ] `oracle_reports` table: source, result, signature, timestamp, referenced event.
- [ ] A mismatch creates a `fraud_flags` entry and is escalated for human review.

### Phase 8: Testing & hardening
- [ ] Integration test for the full demo journey with the passport checked at every step (guide §9).
- [ ] Regression tests that **passport history stays intact** (no overwrites; corrections are linked).
- [ ] Failure tests: failed transaction, stuck transaction, reorg, duplicate callback, replayed signature, unauthorised signer.
- [ ] Security review of the contract and key handling.

### Phase 9: Meeting report additions (members, sites, licences, traceability)
On-chain parts are built (contracts + tests). Backend and app work is still open.

| # | Meeting point | Contract | Still to do off-chain |
|---|---|---|---|
| 01 | Workers: salaries, attendance, work sites | `WorkforceManager` | Worker onboarding UI (opaque salted worker ids, no PII on-chain); attendance devices / supervisor app; payslips |
| 02 | Company payments & management reports | `WorkforceManager` (ledger, stablecoin payroll, cash acknowledgement, cash-risk flags, `orgReport`) | Mobile-money / e-banking provider integration and receipt hashing; payment pages; report dashboards built from events |
| 03 | Permits, concessions, sites, active / dormant | `MineSiteRegistry` (+ lots gated on an Active site in `LotPassport.registerLot`) | Site map; safety-measure photo upload; alerts from `overdueSafetySites` |
| 04 | Licences & expiry reminders | `LicenceRegistry` (Chainlink Automation compatible) | Register the upkeep; turn `LicenceExpiryReminder` / `LicenceExpired` events into email/SMS/dashboard notices |
| 05 | Refinery role | already in place (`REFINERY`, `PROCESS_LOTS`) | confirm the earlier discussion still holds |
| 06 | AI market research & prices | data only: verified reserves (`MineSiteRegistry`), reference prices (`MineralPriceOracle`, Chainlink feeds) | The AI assistant itself (off-chain, advisory only) |
| 07 | QR codes + OCR against smuggling | `LotTagRegistry` | QR printing / random serials; scanner app with OCR comparison |
| 08 | GPS tracking of cargo | `CargoTracker` | Device key provisioning; oracle node comparing GPS track with the planned route |

- [ ] Backend indexer for the new events (workers, payments, licences, sites, tags, trackers).
- [ ] `passport.setSiteRegistry`, `setModule(tags)`, `setModule(tracker)` in the deployment runbook (done in `Deploy.s.sol` when the broadcaster is the admin).
- [ ] Decide whether a suspended / expired licence in `LicenceRegistry` should also suspend the participant in `MineNetRegistry`.

---

## 4. Database tables I touch

| Table | Contents |
|---|---|
| `lot_tokens` | ERC-721 token ID, contract address, chain/network, mint transaction reference |
| `lot_events` | Append-only event history and references to signed evidence or on-chain transactions |
| `documents` | Encrypted document metadata, storage reference, **hash**, owner, access class |
| `inspections` | …including the **attestation** |
| `transfer_confirmations` | Separate sender and receiver confirmations, **signatures**, timestamps |
| `oracle_reports` | Oracle source, comparison result, **signature**, timestamp, referenced event |
| `fraud_flags` | Discrepancy type, severity, related entity, review status, resolution |
| `audit_logs` | Actor, action, target, timestamp, before/after metadata |

*(suggested additions)*: `wallets` (user ↔ address ↔ verified_at), `chain_tx_outbox` (payload, idempotency_key, status, tx_hash, attempts, confirmations).

---

## 5. API endpoints involved

| Method | Endpoint | Web3 role |
|---|---|---|
| POST | `/api/v1/lots` | Starts the async passport mint |
| GET | `/api/v1/lots/{id}/passport` | Passport and event timeline, with on-chain status |
| POST | `/api/v1/documents` | Hashes the document for anchoring |
| POST | `/api/v1/lots/{id}/inspections` | Takes the inspector's signed attestation |
| POST | `/api/v1/transfers/{id}/confirm` | Takes a signed sender or receiver confirmation |
| POST | `/api/v1/oracle/reports` | Takes a signed oracle report |
| GET | `/api/v1/lots/{id}/audit-trail` | Full verifiable history |

*(suggested)*: `POST /api/v1/wallets/challenge`, `POST /api/v1/wallets/verify`, `GET /api/v1/chain/tx/{id}`.

---

## 6. Where this sits in the overall build order

The guide puts **Blockchain passport integration at step 6**, after Auth → Orgs/RBAC → Regulatory verification → Document management → Lot registration. Inspection and custody (step 7) and AI/oracle (step 12) depend on it.

---

## 7. Done when (checkpoints from the guide)

- [ ] **Traceable lot ready**: an eligible miner creates a lot, its documents are secured, and **passport/token status is visible**.
- [ ] **Evidence ready**: an inspector submits a **signed** inspection, and listing eligibility is enforced.
- [ ] **Custody ready**: a transfer cannot finalise until both parties confirm.
- [ ] **Audit ready**: a reviewer can rebuild the full lot journey from the audit trail and passport.

---

## 8. Demo milestone (my part of it)

`Miner registers lot → passport minted → inspector signs → listed → order + escrow → custody transferred (dual-signed) → buyer accepts → settlement → full journey visible on passport`

---

## 9. Open questions to raise with the team

- Is **escrow on-chain** (a smart contract or stablecoin) or handled by a payment provider? The guide only says "confirm provider".
- Should **liens** be shown on-chain against the token?
- Which **oracle sources** are approved, who runs the nodes, and what signing standard do they use?
- Should a **token be minted per derived lot** after processing or refining? Splits and merges need parent/child links.
- Which fields go in **public token metadata**, and which stay private?

---

*Source: MINENET Backend Development Guide (derived from the MINENET whitepaper). The schema, routes and build order are proposals until stakeholders confirm them.*