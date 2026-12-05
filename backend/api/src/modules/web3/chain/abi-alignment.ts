import type { AbiFunction } from 'viem';
import {
  type LoadedDeployment,
  functionsOf,
  signatureOf,
} from './deployment.js';

/**
 * How each Web2 endpoint maps onto the deployed contracts.
 *
 * - `aligned`: the backend holds every value the call needs, in on-chain
 *   units, and the bytes32 hash arguments come from an evidence bundle.
 * - `partial`: the call exists, but the backend is missing an on-chain id or
 *   field (listed in `gaps`), so the client has to supply it.
 * - `web2-only`: deliberately off-chain (no contract counterpart).
 *
 * `abi-alignment.spec.ts` checks every `signature` against the ABIs in
 * `chain/abi`, so a contract change that breaks a mapping fails CI.
 */
export type AlignmentStatus = 'aligned' | 'partial' | 'web2-only';

export type AlignmentEntry = {
  area: string;
  backend: string;
  status: AlignmentStatus;
  calls: { contract: string; signature: string; hashArgs?: string[] }[];
  gaps?: string[];
};

export const ABI_ALIGNMENT: AlignmentEntry[] = [
  /* ------------------------------ access ------------------------------ */
  {
    area: 'access',
    backend: 'POST /organizations',
    status: 'partial',
    calls: [
      {
        contract: 'MineNetRegistry',
        signature: 'registerCompany(address,bytes32,bytes32,bytes32,uint64)',
        hashArgs: ['licenceHash'],
      },
    ],
    gaps: [
      'Organization.orgIdBytes32 exists but is never filled on create; use keccak256(rdbNumber) (ref:<rdb>)',
      'The owner wallet comes from the client; Organization has only payoutWallet',
    ],
  },
  {
    area: 'access',
    backend: 'POST /access/role-requests',
    status: 'aligned',
    calls: [
      {
        contract: 'MineNetRegistry',
        signature: 'requestRole(bytes32,bytes32)',
        hashArgs: ['evidenceHash'],
      },
    ],
  },
  {
    area: 'access',
    backend: 'PATCH /access/role-requests/:id/decide',
    status: 'partial',
    calls: [
      {
        contract: 'MineNetRegistry',
        signature: 'approveRoleRequest(address,bytes32,bytes32)',
        hashArgs: ['decisionHash'],
      },
      {
        contract: 'MineNetRegistry',
        signature: 'rejectRoleRequest(address,bytes32,bytes32)',
        hashArgs: ['reasonHash'],
      },
    ],
    gaps: [
      'The Web2 decision grants the role immediately instead of waiting for the on-chain approval event',
    ],
  },
  {
    area: 'access',
    backend: 'PATCH /organizations/:id/status',
    status: 'partial',
    calls: [
      {
        contract: 'MineNetRegistry',
        signature: 'suspendOrg(bytes32,bytes32)',
        hashArgs: ['reasonHash'],
      },
      {
        contract: 'MineNetRegistry',
        signature: 'reinstateOrg(bytes32,bytes32)',
        hashArgs: ['reasonHash'],
      },
    ],
    gaps: ['Needs Organization.orgIdBytes32'],
  },
  {
    area: 'access',
    backend: 'POST /organizations/:id/renewal-request',
    status: 'partial',
    calls: [
      {
        contract: 'LicenceRegistry',
        signature: 'renewLicence(uint256,uint64,bytes32)',
        hashArgs: ['docHash'],
      },
    ],
    gaps: [
      'No column for the on-chain licenceId (uint256); Organization.licenceNumber is a text reference',
    ],
  },

  /* ---------------------------- compliance ---------------------------- */
  {
    area: 'compliance',
    backend: 'POST /sites',
    status: 'partial',
    calls: [
      {
        contract: 'MineSiteRegistry',
        signature:
          'registerSite(uint256,bytes32,(int32,int32,int16,string,string,string,string,string),bytes32)',
        hashArgs: ['surveyHash'],
      },
    ],
    gaps: [
      'No concessionId; location has district + free text only (contract wants province/district/sector/cell/village + elevation)',
      'lat/lng are float degrees; the contract takes int32 micro-degrees (degToMicro)',
      'siteRefBytes32 / chainSiteId are filled by the SiteRegistered event (new columns)',
    ],
  },
  {
    area: 'compliance',
    backend: 'PATCH /inspections/:id/result',
    status: 'aligned',
    calls: [
      {
        contract: 'LotPassport',
        signature: 'submitInspection(uint256,bool,bytes32)',
        hashArgs: ['reportHash'],
      },
      {
        contract: 'SupplyChain',
        signature:
          'recordCheckpoint((uint256,uint8,uint128,uint8,uint16,bytes32,bytes32))',
      },
    ],
    gaps: [
      'measuredGradePct is a float percent; the contract takes gradeBps (pctToBps)',
    ],
  },
  {
    area: 'compliance',
    backend: 'POST/PATCH /site-reports',
    status: 'partial',
    calls: [
      {
        contract: 'SiteOperations',
        signature:
          'submitReport(uint256,(uint8,bytes32,uint64,uint64,uint32,uint32,bytes32,(bytes32,uint128)[],(bytes32,uint8)[]))',
      },
      {
        contract: 'SiteOperations',
        signature: 'inspectReport(uint256,bool,uint128[],bytes32)',
        hashArgs: ['findingsHash'],
      },
    ],
    gaps: [
      'SiteReport has no per-mineral outputs / tunnel states or on-chain reportId',
    ],
  },
  {
    area: 'compliance',
    backend: 'PATCH /compliance/verifications/:id/decide',
    status: 'partial',
    calls: [
      {
        contract: 'CertificateRegistry',
        signature: 'issue(uint256,bytes32,uint64,bytes32)',
        hashArgs: ['docHash'],
      },
      {
        contract: 'CertificateRegistry',
        signature: 'revoke(uint256,bytes32)',
        hashArgs: ['reasonHash'],
      },
    ],
    gaps: ['DocumentVerification has no certType id / on-chain certId'],
  },
  {
    area: 'compliance',
    backend: 'POST /compliance/audits, PATCH :id/complete',
    status: 'partial',
    calls: [
      {
        contract: 'AuditRegistry',
        signature: 'requestAudit(bytes32,bytes32,bytes32,bytes32)',
        hashArgs: ['scopeHash'],
      },
      {
        contract: 'AuditRegistry',
        signature: 'submitReport(uint256,bool,bytes32,bytes32)',
        hashArgs: ['reportHash', 'summaryHash'],
      },
    ],
    gaps: [
      'Audits target Facility rows, not on-chain orgs; no engagementId column',
    ],
  },

  /* ---------------------------- traceability -------------------------- */
  {
    area: 'traceability',
    backend: 'POST /lots + POST /chain/lots/:id/prepare-register',
    status: 'aligned',
    calls: [
      {
        contract: 'LotPassport',
        signature: 'registerLot(bytes32,bytes32,uint128,uint256,bytes32)',
        hashArgs: ['docsHash'],
      },
      {
        contract: 'SiteOperations',
        signature:
          'registerLotAtSite(address,bytes32,bytes32,uint128,uint256,bytes32,bytes32[])',
        hashArgs: ['docsHash'],
      },
    ],
    gaps: [
      'Needs MineSite.chainSiteId (set by the indexer once the site is registered on-chain)',
    ],
  },
  {
    area: 'traceability',
    backend: 'POST /documents/upload (with lotId)',
    status: 'aligned',
    calls: [
      {
        contract: 'LotPassport',
        signature: 'anchorDocument(uint256,bytes32)',
        hashArgs: ['docHash'],
      },
    ],
  },
  {
    area: 'traceability',
    backend: 'PATCH /lots/:id/freeze',
    status: 'aligned',
    calls: [
      {
        contract: 'LotPassport',
        signature: 'freezeLot(uint256,bytes32)',
        hashArgs: ['reasonHash'],
      },
      {
        contract: 'LotPassport',
        signature: 'unfreezeLot(uint256,bytes32)',
        hashArgs: ['reasonHash'],
      },
    ],
  },
  {
    area: 'traceability',
    backend: 'POST /lots/:id/split',
    status: 'aligned',
    calls: [
      {
        contract: 'SupplyChain',
        signature: 'splitLot(uint256,uint128[],bytes32)',
        hashArgs: ['splitHash'],
      },
    ],
    gaps: ['Child weights are kg in the API; send grams (kgToGrams)'],
  },
  {
    area: 'traceability',
    backend: 'POST /transfers, PATCH :id/confirm-receiver | cancel',
    status: 'aligned',
    calls: [
      {
        contract: 'LotPassport',
        signature: 'initiateCustodyTransfer(uint256,address,bytes32)',
        hashArgs: ['evidenceHash'],
      },
      {
        contract: 'LotPassport',
        signature: 'confirmCustodyTransfer(uint256,bytes32)',
        hashArgs: ['receiptHash'],
      },
      {
        contract: 'LotPassport',
        signature: 'cancelCustodyTransfer(uint256,bytes32)',
        hashArgs: ['reasonHash'],
      },
    ],
  },

  /* ------------------------------- trade ------------------------------ */
  {
    area: 'trade',
    backend: 'POST /marketplace/listings, PATCH :id/cancel',
    status: 'partial',
    calls: [
      {
        contract: 'Marketplace',
        signature:
          'createListing((uint256,address,bytes32,uint8,uint256,uint32,uint64,bytes32))',
        hashArgs: ['termsHash'],
      },
      { contract: 'Marketplace', signature: 'delist(uint256)' },
    ],
    gaps: [
      'On-chain listings sell the whole lot (tokenId); Listing.quantityKg below the lot weight needs splitLot first',
      'No paymentToken, priceModel or on-chain listingId columns; currency must be sent as bytes32 ("str:USD")',
    ],
  },
  {
    area: 'trade',
    backend: 'POST /marketplace/requests',
    status: 'partial',
    calls: [
      {
        contract: 'Marketplace',
        signature:
          'createBuyRequest((bytes32,address,uint128,uint128,uint256,uint16,uint32,uint64,bytes32))',
        hashArgs: ['termsHash'],
      },
    ],
    gaps: [
      'Grade bounds must be converted to bps; no on-chain requestId column',
    ],
  },
  {
    area: 'trade',
    backend: 'PATCH /marketplace/offers/:id/accept',
    status: 'partial',
    calls: [
      {
        contract: 'Marketplace',
        signature:
          'acceptOffer((uint256,address,address,address,uint256,uint32,uint64,uint256,bytes32),bytes)',
        hashArgs: ['termsHash'],
      },
    ],
    gaps: [
      'Negotiation stays Web2 by design, but the accepted offer must be EIP-712 signed by the seller; the API creates a LOCKED Escrow without an on-chain orderId',
    ],
  },
  {
    area: 'trade',
    backend:
      'PATCH /escrows/:id/release | refund, /trade/contracts/:id/dispute',
    status: 'partial',
    calls: [
      { contract: 'EscrowManager', signature: 'confirmDelivery(uint256)' },
      {
        contract: 'EscrowManager',
        signature: 'openDispute(uint256,bytes32)',
        hashArgs: ['claimHash'],
      },
      {
        contract: 'EscrowManager',
        signature: 'submitEvidence(uint256,bool,uint32,bytes32)',
        hashArgs: ['docHash'],
      },
    ],
    gaps: [
      'Escrow has txHash but no orderId; release/refund are decided by the contract, not by the API',
    ],
  },
  {
    area: 'trade',
    backend: 'POST /b2b/agreements',
    status: 'partial',
    calls: [
      {
        contract: 'B2B',
        signature:
          'propose(address,(uint8,(bytes32,uint128,uint16,uint16,uint256,uint32,uint32,uint32),(address,uint32,uint256),bool,address,address,uint32,uint16,uint64,bytes32))',
        hashArgs: ['termsHash'],
      },
      {
        contract: 'B2BServices',
        signature:
          'propose(address,((uint8,uint8,uint256,uint128,uint32,uint32,uint32),address,address,uint32,uint16,uint64,bytes32))',
        hashArgs: ['termsHash'],
      },
    ],
    gaps: [
      'B2bAgreement stores free-form terms; the delivery schedule struct must be built by the client',
    ],
  },

  /* ------------------------------ finance ----------------------------- */
  {
    area: 'finance',
    backend: 'POST /insurance/policies, PATCH :id/activate',
    status: 'aligned',
    calls: [
      {
        contract: 'LotFinance',
        signature: 'requestCover(uint256,address,bytes32)',
        hashArgs: ['requestHash'],
      },
      {
        contract: 'LotFinance',
        signature: 'bindCover(uint256,bytes32,uint64)',
        hashArgs: ['policyHash'],
      },
    ],
    gaps: ['Claims and premiums are Web2 by design'],
  },
  {
    area: 'finance',
    backend: 'POST /financing/loans, PATCH :id/repay',
    status: 'aligned',
    calls: [
      {
        contract: 'LotFinance',
        signature:
          'requestLoan(uint256,address,address,uint256,uint256,uint32,bytes32)',
        hashArgs: ['termsHash'],
      },
      {
        contract: 'LotFinance',
        signature: 'releaseLien(uint256,bytes32)',
        hashArgs: ['proofHash'],
      },
    ],
  },

  /* ------------------------------- supply ----------------------------- */
  {
    area: 'supply',
    backend: 'POST /supply/shipments, PATCH :id/status',
    status: 'partial',
    calls: [
      {
        contract: 'DeliveryManager',
        signature:
          'dispatch((uint256[],address,address,uint64,bytes32,bytes32,bytes32,bytes32,bytes32,uint128[]))',
        hashArgs: ['routeHash'],
      },
      {
        contract: 'DeliveryManager',
        signature: 'confirmDelivery(uint256,uint128[],bytes32,uint8,bytes32)',
        hashArgs: ['podHash'],
      },
    ],
    gaps: [
      'API flags a weight discrepancy above 1%; the contract tolerance is per mineral (default 2%)',
      'Shipment has no on-chain shipmentId; sealId is free text (send it as bytes32, e.g. ref:<seal>)',
    ],
  },
  {
    area: 'supply',
    backend: 'POST /supply/processing, /supply/refinery',
    status: 'partial',
    calls: [
      {
        contract: 'LotPassport',
        signature:
          'processLots(uint256[],(bytes32,bytes32,uint128,bytes32)[],bytes32)',
        hashArgs: ['processHash'],
      },
    ],
    gaps: [
      'Batches reference lots by code and tonnes; the contract consumes input tokenIds and mints outputs in grams',
    ],
  },
  {
    area: 'supply',
    backend: 'POST/PATCH /supply/exports',
    status: 'partial',
    calls: [
      {
        contract: 'SupplyChain',
        signature: 'placeCustomsHold(uint256,bytes32)',
        hashArgs: ['reasonHash'],
      },
      {
        contract: 'SupplyChain',
        signature: 'liftCustomsHold(uint256,bytes32)',
        hashArgs: ['resolutionHash'],
      },
      {
        contract: 'CertificateRegistry',
        signature: 'issue(uint256,bytes32,uint64,bytes32)',
        hashArgs: ['docHash'],
      },
    ],
    gaps: [
      'The 6-document checklist maps to certTypes EXPORT_PERMIT / ROYALTY_RECEIPT / ICGLR_CERTIFICATE / ASSAY_CERTIFICATE',
    ],
  },

  /* ----------------------------- workforce ---------------------------- */
  {
    area: 'workforce',
    backend: 'POST /workforce/workers',
    status: 'partial',
    calls: [
      {
        contract: 'WorkforceManager',
        signature: 'onboardWorker(bytes32,bytes32,address,uint256)',
      },
    ],
    gaps: ['Worker has no workerId bytes32 / wallet / chainSiteId link'],
  },
  {
    area: 'workforce',
    backend: 'POST /workforce/attendance',
    status: 'partial',
    calls: [
      {
        contract: 'WorkforceManager',
        signature: 'recordAttendance(uint256,uint64,bytes32[])',
      },
    ],
    gaps: [
      'Attendance is per worker per row; the contract takes one site-day with many workerIds',
    ],
  },
  {
    area: 'workforce',
    backend: 'POST /workforce/leave, PATCH decide',
    status: 'partial',
    calls: [
      {
        contract: 'PayrollEngine',
        signature: 'requestLeave(uint256,uint8,uint64[],bytes32)',
        hashArgs: ['reasonHash'],
      },
      {
        contract: 'PayrollEngine',
        signature: 'decideLeave(uint256,bool,bytes32)',
        hashArgs: ['noteHash'],
      },
    ],
    gaps: ['Leave is keyed by worker, the contract by hireId'],
  },
  {
    area: 'workforce',
    backend: 'POST /workforce/payroll',
    status: 'partial',
    calls: [
      {
        contract: 'WorkforceManager',
        signature: 'payPayroll(address,bytes32[],uint256[],bytes32)',
      },
      {
        contract: 'WorkforceManager',
        signature:
          'recordPayment((bytes32,address,uint8,uint8,bytes32,uint256,bytes32,bytes32))',
      },
    ],
    gaps: [
      'RWF mobile-money payouts are recorded with recordPayment; stablecoin runs use payPayroll',
    ],
  },
  {
    area: 'workforce',
    backend: 'POST /workforce/staffing-requests',
    status: 'partial',
    calls: [
      {
        contract: 'SiteOperations',
        signature:
          'requestPosition(uint256,(bytes32,uint32,uint32,bytes32,uint8,uint128,uint128,uint8,bytes32))',
        hashArgs: ['requirementsHash'],
      },
      {
        contract: 'SiteOperations',
        signature: 'decidePosition(uint256,uint32,bytes32)',
        hashArgs: ['noteHash'],
      },
    ],
  },
  {
    area: 'workforce',
    backend: 'POST /workforce/extractions',
    status: 'partial',
    calls: [
      {
        contract: 'MineSiteRegistry',
        signature: 'recordExtraction(uint256,bytes32,uint128,bytes32)',
        hashArgs: ['evidenceHash'],
      },
    ],
    gaps: [
      'Since round 3 only inspected shift reports feed the cap (SiteOperations.inspectReport); direct records are regulator-only',
    ],
  },

  /* ----------------------------- web2 only ---------------------------- */
  {
    area: 'web2',
    backend:
      'notifications, support, reports, ai, auth, payroll-wallet, insurance claims, offer negotiation, trade orders & payments, inventory, schedules, facilities, compliance cases, shafts',
    status: 'web2-only',
    calls: [],
  },
  {
    area: 'finance',
    backend: 'GET /finance/rates, /finance/price-guidance',
    status: 'partial',
    calls: [
      { contract: 'OracleRateFeed', signature: 'latestRoundData()' },
      { contract: 'MineralPriceOracle', signature: 'latestPrice(bytes32)' },
    ],
    gaps: [
      'Rates are static in the API; they can be read from the oracles via POST /chain/read',
    ],
  },
];

export type AlignmentReport = {
  network: string;
  chainId: number;
  checkedAt: string;
  totals: Record<AlignmentStatus, number> & { brokenCalls: number };
  entries: (AlignmentEntry & {
    calls: (AlignmentEntry['calls'][number] & {
      found: boolean;
      address?: string;
      hashArgsAreBytes32?: boolean;
      problem?: string;
    })[];
  })[];
};

/** Checks every mapped call against the loaded ABIs. */
export function checkAlignment(d: LoadedDeployment): AlignmentReport {
  let brokenCalls = 0;
  const entries = ABI_ALIGNMENT.map((entry) => ({
    ...entry,
    calls: entry.calls.map((call) => {
      const c = d.byName.get(call.contract);
      if (!c) {
        brokenCalls++;
        return {
          ...call,
          found: false,
          problem: `${call.contract} is not in the deployment`,
        };
      }
      const fn = functionsOf(c.abi).find(
        (f) => signatureOf(f) === call.signature,
      ) as AbiFunction | undefined;
      if (!fn) {
        brokenCalls++;
        const sameName = functionsOf(c.abi)
          .filter((f) => f.name === call.signature.split('(')[0])
          .map(signatureOf);
        return {
          ...call,
          found: false,
          address: c.address,
          problem: sameName.length
            ? `Signature changed; ABI has ${sameName.join(' | ')}`
            : 'Function not in ABI',
        };
      }
      const flat = (
        ps: readonly {
          name?: string;
          type: string;
          components?: readonly unknown[];
        }[],
      ): { name?: string; type: string }[] =>
        ps.flatMap((p) => [
          p,
          ...(p.components ? flat(p.components as typeof ps) : []),
        ]);
      const params = flat(fn.inputs);
      const hashOk = (call.hashArgs ?? []).every((h) =>
        params.some((p) => p.name === h && p.type === 'bytes32'),
      );
      if (!hashOk) brokenCalls++;
      return {
        ...call,
        found: true,
        address: c.address,
        hashArgsAreBytes32: hashOk,
        ...(hashOk
          ? {}
          : { problem: 'A hash argument is missing or not bytes32' }),
      };
    }),
  }));

  const totals = { aligned: 0, partial: 0, 'web2-only': 0, brokenCalls };
  for (const e of entries) totals[e.status]++;
  return {
    network: d.network,
    chainId: d.chainId,
    checkedAt: new Date().toISOString(),
    totals,
    entries,
  };
}
