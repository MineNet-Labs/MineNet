import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaExceptionFilter } from '../src/common/filters/prisma-exception.filter.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('MineNet Core Workflows (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const suffix = Date.now().toString().slice(-6);

  // Track created IDs for clean teardown
  let orgId = '';
  let siteId = '';
  let parentLotId = '';
  let childLot1Id = '';
  let childLot2Id = '';
  let docId = '';
  let procBatchId = '';
  let exportDeclId = '';
  let facilityId = '';
  let verificationId = '';
  let caseId = '';
  // Access-control test fixtures
  let otherOrgId = '';
  const accessUserIds: string[] = [];
  const accessDocIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new PrismaExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    // Clean up test records so local dev DB stays tidy
    if (accessDocIds.length) {
      await prisma.documentAccessLog.deleteMany({
        where: { documentId: { in: accessDocIds } },
      });
      await prisma.evidence.deleteMany({
        where: { documentIds: { hasSome: accessDocIds } },
      });
      await prisma.lotEvent.deleteMany({
        where: { lotId: childLot2Id, eventType: 'DOCUMENT_ADDED' },
      });
      await prisma.document.deleteMany({ where: { id: { in: accessDocIds } } });
    }
    if (accessUserIds.length) {
      await prisma.user.deleteMany({ where: { id: { in: accessUserIds } } });
    }
    if (otherOrgId) {
      await prisma.organization.deleteMany({ where: { id: otherOrgId } });
    }
    if (docId) {
      await prisma.document.deleteMany({ where: { id: docId } });
    }
    if (procBatchId) {
      await prisma.processingBatch.deleteMany({ where: { id: procBatchId } });
    }
    if (exportDeclId) {
      await prisma.exportDeclaration.deleteMany({
        where: { id: exportDeclId },
      });
    }
    if (facilityId) {
      await prisma.facility.deleteMany({ where: { id: facilityId } });
    }
    if (verificationId) {
      await prisma.documentVerification.deleteMany({
        where: { id: verificationId },
      });
    }
    if (caseId) {
      await prisma.complianceCase.deleteMany({ where: { id: caseId } });
    }
    if (childLot1Id || childLot2Id) {
      await prisma.mineralLot.deleteMany({
        where: { id: { in: [childLot1Id, childLot2Id].filter(Boolean) } },
      });
    }
    if (parentLotId) {
      await prisma.mineralLot.deleteMany({ where: { id: parentLotId } });
    }
    if (orgId) {
      await prisma.organization.deleteMany({ where: { id: orgId } });
    }
    await app.close();
  });

  it('GET /api/v1/health returns ok', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('minenet-api');
  });

  it('enforces licence-gated lot registration, inspection, and lot split mass-balance', async () => {
    // 1. Create PENDING organization
    const orgRes = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .send({
        name: `E2E Test Mine Co ${suffix}`,
        kind: 'Mining company',
        rdbNumber: `RDB-E2E-${suffix}`,
        licenceNumber: `ML-E2E-${suffix}`,
        licenceExpiryAt: '2028-12-31T00:00:00.000Z',
        status: 'PENDING',
      })
      .expect(201);
    orgId = orgRes.body.id;

    // 2. Create ACTIVE site
    const siteRes = await request(app.getHttpServer())
      .post('/api/v1/sites')
      .send({
        code: `SITE-E2E-${suffix}`,
        name: 'E2E Test Site',
        district: 'Ngororero',
        location: 'Western Province',
        lat: -1.9,
        lng: 29.6,
        areaHa: 50,
        minerals: ['Coltan'],
        licence: `ML-E2E-${suffix}`,
        licenceExpiry: '2028-12-31T00:00:00.000Z',
        manager: 'Test Manager',
        organizationId: orgId,
      })
      .expect(201);
    siteId = siteRes.body.id;

    // 3. Lot registration MUST fail while org is PENDING
    await request(app.getHttpServer())
      .post('/api/v1/lots')
      .send({
        lotCode: `LOT-E2E-${suffix}`,
        mineralType: 'Coltan',
        quantityKg: 1000,
        gradePct: 32.5,
        organizationId: orgId,
        siteId,
      })
      .expect(400);

    // 4. Regulator validates org -> lot registration succeeds
    await request(app.getHttpServer())
      .patch(`/api/v1/organizations/${orgId}/status`)
      .send({ status: 'VALIDATED' })
      .expect(200);

    const lotRes = await request(app.getHttpServer())
      .post('/api/v1/lots')
      .send({
        lotCode: `LOT-E2E-${suffix}`,
        mineralType: 'Coltan',
        quantityKg: 1000,
        gradePct: 32.5,
        organizationId: orgId,
        siteId,
      })
      .expect(201);
    parentLotId = lotRes.body.id;
    expect(lotRes.body.events.length).toBe(1);
    expect(lotRes.body.events[0].eventType).toBe('REGISTERED');

    // 5. Inspect lot and pass assay
    const inspRes = await request(app.getHttpServer())
      .post('/api/v1/inspections')
      .send({ lotId: parentLotId, type: 'Pre-export certification' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/inspections/${inspRes.body.id}/result`)
      .send({
        passed: true,
        measuredGradePct: 33.1,
        sampleId: `SMP-${suffix}`,
        method: 'XRF',
        findings: 'Verified conflict-free',
      })
      .expect(200);

    // 6. Lot split rejects mass-balance violation (700 + 400 > 1000)
    await request(app.getHttpServer())
      .post(`/api/v1/lots/${parentLotId}/split`)
      .send({ childQuantitiesKg: [700, 400] })
      .expect(400);

    // 7. Valid lot split (600 + 400 = 1000)
    const splitRes = await request(app.getHttpServer())
      .post(`/api/v1/lots/${parentLotId}/split`)
      .send({ childQuantitiesKg: [600, 400] })
      .expect(201);
    expect(splitRes.body.parent.status).toBe('CONSUMED');
    expect(splitRes.body.children).toHaveLength(2);
    childLot1Id = splitRes.body.children[0].id;
    childLot2Id = splitRes.body.children[1].id;
  });

  it('runs marketplace listing -> offer -> auto-escrow -> release', async () => {
    const listRes = await request(app.getHttpServer())
      .post('/api/v1/marketplace/listings')
      .send({ lotId: childLot1Id, pricePerKg: 45, currency: 'USD' })
      .expect(201);

    const offerRes = await request(app.getHttpServer())
      .post('/api/v1/marketplace/offers')
      .send({
        lotId: childLot1Id,
        listingId: listRes.body.id,
        buyerName: 'E2E Buyer SA',
        pricePerKg: 45,
        quantityKg: 600,
      })
      .expect(201);

    const acceptRes = await request(app.getHttpServer())
      .patch(`/api/v1/marketplace/offers/${offerRes.body.id}/accept`)
      .expect(200);
    expect(acceptRes.body.escrow.status).toBe('LOCKED');
    expect(acceptRes.body.escrow.amount).toBe(27000);

    const releaseRes = await request(app.getHttpServer())
      .patch(`/api/v1/escrows/${acceptRes.body.escrow.id}/release`)
      .send({ lienRepaid: 0 })
      .expect(200);
    expect(releaseRes.body.status).toBe('RELEASED');
  });

  it('encrypts, downloads, and verifies uploaded documents', async () => {
    const content = Buffer.from(`MineNet assay certificate ${suffix}`);
    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/documents/upload')
      .field('docType', 'AssayReport')
      .field('uploadedBy', 'E2E Tester')
      .field('organizationId', orgId)
      .field('lotId', childLot2Id)
      .attach('file', content, 'assay.txt')
      .expect(201);

    docId = uploadRes.body.id;
    expect(uploadRes.body.encrypted).toBe(true);
    expect(uploadRes.body.sha256Hash).toMatch(/^0x[0-9a-f]{64}$/);
    expect(uploadRes.body.keccak256Hash).toMatch(/^0x[0-9a-f]{64}$/);

    const downloadRes = await request(app.getHttpServer())
      .get(`/api/v1/documents/${docId}/download`)
      .expect(200);
    expect(downloadRes.text).toBe(content.toString());

    const verifyRes = await request(app.getHttpServer())
      .post(`/api/v1/documents/${docId}/verify`)
      .send({
        sha256Hash: uploadRes.body.sha256Hash,
        keccak256Hash: uploadRes.body.keccak256Hash,
      })
      .expect(201);
    expect(verifyRes.body.valid).toBe(true);
  });

  it('only lets the right people open private documents, and logs every attempt', async () => {
    const jwt = app.get(JwtService);
    const otherOrg = await prisma.organization.create({
      data: { name: `E2E Other Co ${suffix}`, kind: 'Buyer' },
    });
    otherOrgId = otherOrg.id;
    const mkUser = async (
      tag: string,
      roles: ('MINER' | 'BUYER' | 'REGULATOR')[],
      organizationId: string | null,
    ) => {
      const u = await prisma.user.create({
        data: {
          email: `e2e-${tag}-${suffix}@minenet.test`,
          roles,
          organizationId,
        },
      });
      accessUserIds.push(u.id);
      const token = await jwt.signAsync({
        sub: u.id,
        roles,
        organizationId,
      });
      return `Bearer ${token}`;
    };
    const owner = await mkUser('owner', ['MINER'], orgId);
    const outsider = await mkUser('outsider', ['BUYER'], otherOrgId);
    const regulator = await mkUser('regulator', ['REGULATOR'], null);

    const content = Buffer.from(`MineNet worker ID scan ${suffix}`);
    const up = await request(app.getHttpServer())
      .post('/api/v1/documents/upload')
      .set('Authorization', owner)
      .field('docType', 'WorkerID')
      .field('uploadedBy', 'E2E Owner')
      .field('lotId', childLot2Id)
      .attach('file', content, 'worker-id.txt')
      .expect(201);
    const id: string = up.body.id;
    accessDocIds.push(id);
    // Defaults to the uploader's organisation and records who uploaded it.
    expect(up.body.organizationId).toBe(orgId);
    expect(up.body.uploadedById).toBe(accessUserIds[0]);

    // Owner organisation and regulator can open it; another company cannot.
    const ok = await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/download`)
      .set('Authorization', owner)
      .expect(200);
    expect(ok.text).toBe(content.toString());
    expect(ok.headers['cache-control']).toBe('no-store');
    await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/download`)
      .set('Authorization', regulator)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/download`)
      .set('Authorization', outsider)
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}`)
      .set('Authorization', outsider)
      .expect(403);
    const anchor: string = up.body.evidence.anchorHash;
    await request(app.getHttpServer())
      .get(`/api/v1/evidence/${anchor}/files/0`)
      .set('Authorization', outsider)
      .expect(403);

    // Lists never show what a download would refuse.
    const list = await request(app.getHttpServer())
      .get('/api/v1/documents?limit=100')
      .set('Authorization', outsider)
      .expect(200);
    const listed = (list.body.data ?? list.body) as { id: string }[];
    expect(listed.some((d) => d.id === id)).toBe(false);

    // Outsiders can't upload into someone else's lot or delete their files.
    await request(app.getHttpServer())
      .post('/api/v1/documents/upload')
      .set('Authorization', outsider)
      .field('docType', 'Spoof')
      .field('uploadedBy', 'E2E Outsider')
      .field('lotId', childLot2Id)
      .attach('file', Buffer.from('x'), 'x.txt')
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/api/v1/documents/${id}`)
      .set('Authorization', outsider)
      .expect(403);
    // Regulators are read-only.
    await request(app.getHttpServer())
      .delete(`/api/v1/documents/${id}`)
      .set('Authorization', regulator)
      .expect(403);

    // A regulator can preview what the file holds without downloading it.
    const preview = await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/preview`)
      .set('Authorization', regulator)
      .expect(200);
    expect(preview.body.content).toMatchObject({
      kind: 'text',
      inline: true,
      text: { excerpt: content.toString(), truncated: false },
    });
    expect(preview.body.belongsTo.lot.id).toBe(childLot2Id);
    expect(preview.body.integrity).toMatchObject({
      verified: true,
      sha256: up.body.sha256Hash,
    });
    const inline = await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/preview/content`)
      .set('Authorization', regulator)
      .expect(200);
    expect(inline.headers['content-type']).toMatch(/^text\/plain/);
    expect(inline.headers['content-disposition']).toMatch(/^inline/);
    expect(inline.headers['content-security-policy']).toContain('sandbox');
    expect(inline.text).toBe(content.toString());
    await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/preview`)
      .set('Authorization', outsider)
      .expect(403);

    // The audit trail records allowed and refused attempts with the reason.
    const log = await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/access-log`)
      .set('Authorization', owner)
      .expect(200);
    const entries = log.body as {
      action: string;
      allowed: boolean;
      reason: string;
    }[];
    expect(entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'DOWNLOAD',
          allowed: true,
          reason: 'organization',
        }),
        expect.objectContaining({
          action: 'DOWNLOAD',
          allowed: true,
          reason: 'oversight',
        }),
        expect.objectContaining({
          action: 'DOWNLOAD',
          allowed: false,
          reason: 'denied',
        }),
        expect.objectContaining({ action: 'DELETE', allowed: false }),
        expect.objectContaining({
          action: 'PREVIEW',
          allowed: true,
          reason: 'oversight',
        }),
        expect.objectContaining({ action: 'PREVIEW', allowed: false }),
      ]),
    );
    await request(app.getHttpServer())
      .get(`/api/v1/documents/${id}/access-log`)
      .set('Authorization', outsider)
      .expect(403);
  });

  it('pins documents to IPFS and resolves the on-chain anchor back to its manifest', async () => {
    const content = Buffer.from(`MineNet export permit ${suffix}`);
    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/documents/upload')
      .field('docType', 'ExportPermit')
      .field('uploadedBy', 'E2E Tester')
      .field('lotId', childLot2Id)
      .attach('file', content, 'permit.txt')
      .expect(201);

    // Private file: only ciphertext is pinned and the key never leaves the API.
    expect(uploadRes.body.cid).toMatch(/^bafk/);
    expect(uploadRes.body.wrappedKey).toBeUndefined();
    const anchor: string = uploadRes.body.evidence.anchorHash;
    expect(anchor).toMatch(/^0x[0-9a-f]{64}$/);
    expect(uploadRes.body.chain).toMatchObject({
      contract: 'LotPassport',
      functionName: 'anchorDocument',
    });

    // A verifier holding only the bytes32 from the chain gets the manifest back.
    const resolved = await request(app.getHttpServer())
      .get(`/api/v1/evidence/resolve/${anchor}`)
      .expect(200);
    expect(resolved.body.verified).toBe(true);
    expect(resolved.body.cid).toBe(uploadRes.body.evidence.manifestCid);
    expect(resolved.body.manifest.files[0]).toMatchObject({
      cid: uploadRes.body.cid,
      sha256: uploadRes.body.sha256Hash,
      encryption: 'AES-256-GCM/envelope-v1',
    });
    expect(resolved.body.manifest.files[0].name).toBeUndefined();

    const file = await request(app.getHttpServer())
      .get(`/api/v1/evidence/${anchor}/files/0`)
      .expect(200);
    expect(file.text).toBe(content.toString());

    // The passport event carries the anchor so the indexer can confirm it on-chain.
    const events = await request(app.getHttpServer())
      .get(`/api/v1/lots/${childLot2Id}/events`)
      .expect(200);
    expect(
      events.body.some((e: { dataHash: string }) => e.dataHash === anchor),
    ).toBe(true);

    // Public bundle with structured data (e.g. listing terms).
    const bundle = await request(app.getHttpServer())
      .post('/api/v1/evidence')
      .send({
        kind: 'LISTING_TERMS',
        visibility: 'PUBLIC',
        data: { pricePerKgUsd: 52 },
      })
      .expect(201);
    const pub = await request(app.getHttpServer())
      .get(`/api/v1/evidence/resolve/${bundle.body.manifestCid}`)
      .expect(200);
    expect(pub.body.manifest.data).toEqual({ pricePerKgUsd: 52 });
    expect(pub.body.anchorHash).toBe(bundle.body.anchorHash);

    const prepared = await request(app.getHttpServer())
      .post('/api/v1/chain/tx/prepare')
      .send({
        contract: 'LotPassport',
        functionName: 'anchorDocument',
        args: ['1', anchor],
      })
      .expect(201);
    expect(prepared.body.function).toBe('anchorDocument(uint256,bytes32)');
    expect(prepared.body.data).toMatch(/^0x/);
  });

  it('blocks double-pledging loans and enforces supply chain mass-balance & export rules', async () => {
    // 1. Loan double-pledge block
    const loan1 = await request(app.getHttpServer())
      .post('/api/v1/financing/loans')
      .send({
        lotId: childLot2Id,
        financierCode: 'umurenge',
        financierName: 'Umurenge Trade Finance',
        amount: 5000,
        ratePct: 11,
        termDays: 60,
        purpose: 'Working capital',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/financing/loans/${loan1.body.id}/approve`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/financing/loans')
      .send({
        lotId: childLot2Id,
        financierCode: 'kivu',
        financierName: 'Kivu Capital',
        amount: 3000,
        ratePct: 12,
        termDays: 30,
        purpose: 'Double pledge attempt',
      })
      .expect(409);

    // 2. Processing batch mass-balance enforcement
    const batchRes = await request(app.getHttpServer())
      .post('/api/v1/supply/processing')
      .send({
        lotCode: `LOT-E2E-${suffix}-S2`,
        mineralType: 'Coltan',
        inputT: 1.0,
      })
      .expect(201);
    procBatchId = batchRes.body.id;

    await request(app.getHttpServer())
      .patch(`/api/v1/supply/processing/${procBatchId}`)
      .send({ outputT: 1.5 })
      .expect(400);

    // 3. Export declaration requires all 6 customs docs before SUBMITTED
    const declRes = await request(app.getHttpServer())
      .post('/api/v1/supply/exports')
      .send({
        lotCode: `LOT-E2E-${suffix}-S2`,
        mineralType: 'Coltan',
        qtyKg: 400,
        destination: 'Antwerp, BE',
        buyer: 'Umicore Trading',
        valueUsd: 18000,
      })
      .expect(201);
    exportDeclId = declRes.body.id;
    expect(declRes.body.royaltyUsd).toBe(720); // 4% of 18,000

    await request(app.getHttpServer())
      .patch(`/api/v1/supply/exports/${exportDeclId}`)
      .send({ status: 'SUBMITTED' })
      .expect(400);
  });

  it('computes 26-day staffing budget, approvals queue, price guidance, and KPI summary', async () => {
    const staffRes = await request(app.getHttpServer())
      .post('/api/v1/workforce/staffing-requests')
      .send({
        siteId,
        roleCategory: 'Driller',
        availableWorkers: 10,
        neededWorkers: 5,
        dailyRateRwf: 10000,
        justification: 'New shaft shift',
        requestedBy: 'HR Lead',
      })
      .expect(201);
    expect(staffRes.body.monthlyBudgetRwf).toBe(1_300_000); // 5 * 10000 * 26

    const approvalsRes = await request(app.getHttpServer())
      .get('/api/v1/workforce/approvals')
      .expect(200);
    expect(approvalsRes.body.totalPending).toBeGreaterThanOrEqual(1);

    const priceRes = await request(app.getHttpServer())
      .get('/api/v1/finance/price-guidance?mineral=Coltan&grade=30')
      .expect(200);
    expect(priceRes.body.mid).toBeGreaterThan(0);

    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/reports/summary')
      .expect(200);
    expect(summaryRes.body.lots.total).toBeGreaterThanOrEqual(1);

    const pagedLots = await request(app.getHttpServer())
      .get('/api/v1/lots?page=1&limit=2')
      .expect(200);
    expect(Array.isArray(pagedLots.body.data)).toBe(true);
    expect(pagedLots.body.pager.page).toBe(1);
    expect(pagedLots.body.pager.limit).toBe(2);
    expect(pagedLots.body.pager.total).toBeGreaterThanOrEqual(1);

    const anomaliesRes = await request(app.getHttpServer())
      .get('/api/v1/reports/anomalies')
      .expect(200);
    expect(Array.isArray(anomaliesRes.body.flags)).toBe(true);

    const activityRes = await request(app.getHttpServer())
      .get('/api/v1/supply/activity?page=1&limit=4')
      .expect(200);
    expect(Array.isArray(activityRes.body.data)).toBe(true);
    expect(activityRes.body.pager.limit).toBe(4);
  });

  it('enforces multi-role RBAC via x-dev-roles and supports user multi-role updates', async () => {
    // MINER alone is forbidden from regulator org validation
    await request(app.getHttpServer())
      .patch(`/api/v1/organizations/${orgId}/status`)
      .set('x-dev-roles', 'MINER')
      .send({ status: 'VALIDATED' })
      .expect(403);

    // Multi-role MINER,REGULATOR is allowed
    await request(app.getHttpServer())
      .patch(`/api/v1/organizations/${orgId}/status`)
      .set('x-dev-roles', 'MINER,REGULATOR')
      .send({ status: 'VALIDATED' })
      .expect(200);

    // Register a test user and assign multiple roles + staff seats
    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: `e2e-role-${suffix}@minenet.rw`,
        password: 'TestPassword123!',
        fullName: 'Multi Role Tester',
        roles: ['MINER'],
        organizationId: orgId,
      })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/auth/users/${reg.body.user.id}/roles`)
      .set('x-dev-roles', 'ADMIN')
      .send({
        roles: ['MINER', 'PROCESSOR'],
        staffRoles: ['SITE_MANAGER', 'HR'],
      })
      .expect(200);
    expect(updated.body.roles).toEqual(['MINER', 'PROCESSOR']);
    expect(updated.body.staffRoles).toEqual(['SITE_MANAGER', 'HR']);

    await prisma.user.delete({ where: { id: reg.body.user.id } });
  });

  it('runs compliance oversight workflow (facilities, audits, verifications & cases)', async () => {
    const facRes = await request(app.getHttpServer())
      .post('/api/v1/compliance/facilities')
      .send({
        name: `E2E Refinery ${suffix}`,
        facilityType: 'Refinery',
        location: 'Kigali, RW',
        lat: -1.93,
        lng: 30.12,
        operator: 'E2E Refining Ltd',
        licence: `RF-E2E-${suffix}`,
      })
      .expect(201);
    facilityId = facRes.body.id;

    const auditRes = await request(app.getHttpServer())
      .post('/api/v1/compliance/audits')
      .send({
        auditType: 'Process Audit',
        facilityId,
        dueAt: '2026-12-20T09:00:00.000Z',
        priority: 'HIGH',
        auditor: 'Leah Ndayisaba',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/compliance/audits/${auditRes.body.id}/complete`)
      .send({ result: 'FAIL', findings: 'Missing assay records' })
      .expect(200);

    const facCheck = await prisma.facility.findUnique({
      where: { id: facilityId },
    });
    expect(facCheck?.compliance).toBe('NON_COMPLIANT');

    const verRes = await request(app.getHttpServer())
      .post('/api/v1/compliance/verifications')
      .send({
        verifyType: 'Origin Certificate',
        ref: `LOT-E2E-${suffix}`,
        submittedBy: 'E2E Submitter',
      })
      .expect(201);
    verificationId = verRes.body.id;

    await request(app.getHttpServer())
      .patch(`/api/v1/compliance/verifications/${verificationId}/decide`)
      .send({ status: 'APPROVED', note: 'Verified against register' })
      .expect(200);

    const caseRes = await request(app.getHttpServer())
      .post('/api/v1/compliance/cases')
      .send({
        ref: `LOT-E2E-${suffix}`,
        issue: 'Missing weight slip',
        responsible: 'Logistics Officer',
        stage: 'Receiving',
      })
      .expect(201);
    caseId = caseRes.body.id;

    const noteRes = await request(app.getHttpServer())
      .post(`/api/v1/compliance/cases/${caseId}/notes`)
      .send({ by: 'Auditor', text: 'Weight slip received' })
      .expect(201);
    expect(noteRes.body.notes).toHaveLength(1);

    await request(app.getHttpServer())
      .patch(`/api/v1/compliance/cases/${caseId}/status`)
      .send({ status: 'CLOSED' })
      .expect(200);
  });

  it('runs advisory AI endpoints (NL search, lot journey summary, compliance assistant & risk ranking)', async () => {
    const searchRes = await request(app.getHttpServer())
      .post('/api/v1/ai/search')
      .send({ query: '300 kg coltan verified 30%' })
      .expect(201);
    expect(searchRes.body.advisory).toBe(true);
    expect(searchRes.body.parsedFilters.mineralType).toBe('Coltan');
    expect(searchRes.body.parsedFilters.minQuantityKg).toBe(300);
    expect(searchRes.body.parsedFilters.verifiedOnly).toBe(true);

    const summaryRes = await request(app.getHttpServer())
      .get(`/api/v1/ai/lots/${childLot2Id}/summary`)
      .expect(200);
    expect(summaryRes.body.advisory).toBe(true);
    expect(typeof summaryRes.body.summary).toBe('string');

    const assistantRes = await request(app.getHttpServer())
      .get(`/api/v1/ai/lots/${childLot2Id}/compliance-assistant`)
      .expect(200);
    expect(Array.isArray(assistantRes.body.checks)).toBe(true);

    const riskRes = await request(app.getHttpServer())
      .get('/api/v1/ai/auditor/risk-ranking?limit=10')
      .expect(200);
    expect(Array.isArray(riskRes.body.ranked)).toBe(true);
  });
});
