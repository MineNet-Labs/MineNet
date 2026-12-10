import { StorageVisibility } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  type AccessTarget,
  type Actor,
  DocumentAccessService,
} from './document-access.service.js';
import { type LotLinks, disclosureClass } from './lot-disclosure.js';

const SELLER = '0x00000000000000000000000000000000000000a1';
const PARTY = '0x00000000000000000000000000000000000000b2';
const STRANGER = '0x00000000000000000000000000000000000000c3';

function service(lots: string[] = ['7']) {
  const links = {
    lotsOfAnchor: vi.fn(async () => [...lots]),
    isParty: vi.fn(async (w: string) => w.toLowerCase() === PARTY),
    sameCompany: vi.fn(async () => false),
  };
  const prisma = { mineralLot: { findFirst: vi.fn(async () => null) } };
  return {
    links,
    svc: new DocumentAccessService(
      prisma as unknown as PrismaService,
      links as unknown as LotLinks,
    ),
  };
}

const actor = (roles: string[], wallet = STRANGER): Actor => ({
  userId: 'u-x',
  roles,
  organizationId: 'org-x',
  wallet,
  anonymousDev: false,
});

const bundle = (kind: string): AccessTarget => ({
  visibility: StorageVisibility.PRIVATE,
  organizationId: 'org-seller',
  lotId: null,
  ownerUserId: 'u-seller',
  kind,
  anchor: '0x' + '1'.repeat(64),
  ownerWallet: SELLER,
});

describe('lot disclosure', () => {
  it('classifies evidence kinds', () => {
    expect(disclosureClass('LOT_REGISTRATION')).toBe('disclosure');
    expect(disclosureClass('INSPECTION_REPORT')).toBe('disclosure');
    expect(disclosureClass('CUSTODY_HANDOVER')).toBe('custody');
    expect(disclosureClass('CHECKPOINT_BORDER')).toBe('custody');
    expect(disclosureClass('EMPLOYMENT_CONTRACT')).toBe('private');
    expect(disclosureClass('LOAN_TERMS')).toBe('private');
    expect(disclosureClass('SOMETHING_NEW')).toBe('private');
  });

  it('lets a licensed buyer read a lot disclosure', async () => {
    const { svc } = service();
    expect(
      await svc.readReason(actor(['BUYER']), bundle('LOT_REGISTRATION')),
    ).toBe('lot-disclosure');
    expect(
      await svc.readReason(actor(['REFINERY']), bundle('INSPECTION_REPORT')),
    ).toBe('lot-disclosure');
  });

  it('keeps disclosures from wallets that are neither buyers nor parties', async () => {
    const { svc } = service();
    expect(
      await svc.readReason(actor(['TRANSPORTER']), bundle('LOT_REGISTRATION')),
    ).toBeNull();
  });

  it('shows custody records to the lot parties only', async () => {
    const { svc } = service();
    expect(
      await svc.readReason(actor(['BUYER']), bundle('CUSTODY_HANDOVER')),
    ).toBeNull();
    expect(
      await svc.readReason(actor(['BUYER'], PARTY), bundle('CUSTODY_HANDOVER')),
    ).toBe('lot-participant');
    expect(await svc.readReason(actor(['CUSTOMS']), bundle('PICKUP'))).toBe(
      'customs',
    );
  });

  it("never shows the seller's private records, even to the lot's buyer", async () => {
    const { svc, links } = service();
    for (const kind of [
      'EMPLOYMENT_CONTRACT',
      'SITE_SURVEY',
      'LOAN_TERMS',
      'COMPANY_LICENCE',
      'PAYMENT_RECEIPT',
    ]) {
      expect(
        await svc.readReason(actor(['BUYER'], PARTY), bundle(kind)),
      ).toBeNull();
      expect(
        await svc.readReason(actor(['CUSTOMS'], PARTY), bundle(kind)),
      ).toBeNull();
    }
    expect(links.lotsOfAnchor).not.toHaveBeenCalled();
  });

  it('refuses a lot kind that was never recorded against a lot on-chain', async () => {
    const { svc } = service([]);
    expect(
      await svc.readReason(actor(['BUYER'], PARTY), bundle('LOT_REGISTRATION')),
    ).toBeNull();
  });

  it("still lets the seller's company and oversight read everything", async () => {
    const { svc, links } = service();
    links.sameCompany.mockResolvedValueOnce(true);
    expect(
      await svc.readReason(
        actor(['MINER'], '0x00000000000000000000000000000000000000d4'),
        bundle('EMPLOYMENT_CONTRACT'),
      ),
    ).toBe('organization');
    expect(
      await svc.readReason(actor(['REGULATOR']), bundle('LOAN_TERMS')),
    ).toBe('oversight');
    expect(
      await svc.readReason(
        { ...actor(['MINER']), userId: 'u-seller' },
        bundle('LOAN_TERMS'),
      ),
    ).toBe('uploader');
  });
});
