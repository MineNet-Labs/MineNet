import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { DocumentAccessAction, StorageVisibility } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  type AccessTarget,
  type Actor,
  DocumentAccessService,
} from './document-access.service.js';

type UserRow = {
  id: string;
  roles: string[];
  organizationId: string | null;
  walletAddress: string | null;
  isSuspended: boolean;
};

/** A Prisma stand-in: users by id, a set of lots the user takes part in, and a log sink. */
function setup(opts: { users?: UserRow[]; participatingLots?: string[] } = {}) {
  const users = new Map((opts.users ?? []).map((u) => [u.id, u]));
  const lots = new Set(opts.participatingLots ?? []);
  const logs: Record<string, unknown>[] = [];
  const prisma = {
    user: {
      findUnique: vi.fn(
        async ({ where }: { where: { id: string } }) =>
          users.get(where.id) ?? null,
      ),
    },
    mineralLot: {
      findFirst: vi.fn(
        async ({ where }: { where: { AND: [{ id: string }, unknown] } }) =>
          lots.has(where.AND[0].id) ? { id: where.AND[0].id } : null,
      ),
      findMany: vi.fn(async () => [...lots].map((id) => ({ id }))),
    },
    documentAccessLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        logs.push(data);
        return data;
      }),
    },
  };
  const service = new DocumentAccessService(prisma as unknown as PrismaService);
  return { service, prisma, logs };
}

const actor = (over: Partial<Actor> = {}): Actor => ({
  userId: 'u1',
  roles: ['MINER'],
  organizationId: 'org-a',
  wallet: '0xAbC0000000000000000000000000000000000001',
  anonymousDev: false,
  ...over,
});

const privateDoc = (over: Partial<AccessTarget> = {}): AccessTarget => ({
  visibility: StorageVisibility.PRIVATE,
  organizationId: 'org-b',
  lotId: null,
  ownerUserId: 'someone-else',
  ...over,
});

describe('DocumentAccessService', () => {
  const authEnabled = process.env.AUTH_ENABLED;
  afterEach(() => {
    process.env.AUTH_ENABLED = authEnabled;
  });

  describe('read policy', () => {
    it('refuses a private document of another organisation', async () => {
      const { service } = setup();
      expect(await service.readReason(actor(), privateDoc())).toBeNull();
    });

    it('allows public documents to anyone signed in', async () => {
      const { service } = setup();
      expect(
        await service.readReason(
          actor({ organizationId: null, wallet: null }),
          privateDoc({ visibility: StorageVisibility.PUBLIC }),
        ),
      ).toBe('public');
    });

    it('allows members of the owning organisation', async () => {
      const { service } = setup();
      expect(
        await service.readReason(
          actor(),
          privateDoc({ organizationId: 'org-a' }),
        ),
      ).toBe('organization');
    });

    it('allows the uploader even after changing organisation', async () => {
      const { service } = setup();
      expect(
        await service.readReason(
          actor({ organizationId: 'org-z' }),
          privateDoc({ ownerUserId: 'u1' }),
        ),
      ).toBe('uploader');
    });

    it.each(['ADMIN', 'REGULATOR', 'AUDITOR'])(
      'allows %s oversight',
      async (role) => {
        const { service } = setup();
        expect(
          await service.readReason(actor({ roles: [role] }), privateDoc()),
        ).toBe('oversight');
      },
    );

    it('allows participants of the document lot, and only that lot', async () => {
      const { service } = setup({ participatingLots: ['lot-1'] });
      expect(
        await service.readReason(actor(), privateDoc({ lotId: 'lot-1' })),
      ).toBe('lot-participant');
      expect(
        await service.readReason(actor(), privateDoc({ lotId: 'lot-2' })),
      ).toBeNull();
    });

    it('lets customs read lot documents but not organisation files', async () => {
      const { service } = setup();
      const customs = actor({ roles: ['CUSTOMS'], organizationId: null });
      expect(
        await service.readReason(customs, privateDoc({ lotId: 'lot-9' })),
      ).toBe('customs');
      expect(await service.readReason(customs, privateDoc())).toBeNull();
    });

    it('does not let a buyer or inspector read files outside their lots', async () => {
      const { service } = setup({ participatingLots: ['lot-1'] });
      for (const role of ['BUYER', 'INSPECTOR', 'TRANSPORTER']) {
        expect(
          await service.readReason(
            actor({ roles: [role], organizationId: null }),
            privateDoc(),
          ),
        ).toBeNull();
      }
    });
  });

  describe('manage policy', () => {
    it('keeps regulators read-only', () => {
      const { service } = setup();
      expect(
        service.manageReason(actor({ roles: ['REGULATOR'] }), privateDoc()),
      ).toBeNull();
    });

    it('lets the owning organisation and ADMIN manage', () => {
      const { service } = setup();
      expect(
        service.manageReason(actor(), privateDoc({ organizationId: 'org-a' })),
      ).toBe('organization');
      expect(
        service.manageReason(actor({ roles: ['ADMIN'] }), privateDoc()),
      ).toBe('oversight');
    });
  });

  describe('actor', () => {
    const row: UserRow = {
      id: 'u1',
      roles: ['MINER'],
      organizationId: 'org-db',
      walletAddress: null,
      isSuspended: false,
    };

    it('trusts the database, not stale token claims', async () => {
      const { service } = setup({ users: [row] });
      const a = await service.actor({
        user: { sub: 'u1', roles: ['ADMIN'], organizationId: 'org-token' },
      });
      expect(a.roles).toEqual(['MINER']);
      expect(a.organizationId).toBe('org-db');
    });

    it('refuses suspended and unknown users', async () => {
      const { service } = setup({ users: [{ ...row, isSuspended: true }] });
      await expect(
        service.actor({ user: { sub: 'u1', roles: [] } }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.actor({ user: { sub: 'ghost', roles: [] } }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('requires a token when AUTH_ENABLED=true', async () => {
      process.env.AUTH_ENABLED = 'true';
      const { service } = setup();
      await expect(service.actor({})).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('lets anonymous requests through only while auth is disabled', async () => {
      process.env.AUTH_ENABLED = 'false';
      const { service } = setup();
      const a = await service.actor({});
      expect(a.anonymousDev).toBe(true);
      expect(await service.readReason(a, privateDoc())).toBe('auth-disabled');
    });

    it('ignores the dev-user shortcut when auth is enabled', async () => {
      process.env.AUTH_ENABLED = 'true';
      const { service } = setup();
      await expect(
        service.actor({ user: { sub: 'dev-user', roles: ['ADMIN'] } }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('authorize + audit log', () => {
    const row: UserRow = {
      id: 'u1',
      roles: ['BUYER'],
      organizationId: 'org-a',
      walletAddress: null,
      isSuspended: false,
    };

    it('logs a refused download and throws 403', async () => {
      const { service, logs } = setup({ users: [row] });
      await expect(
        service.authorize(
          { user: { sub: 'u1', roles: [] }, ip: '10.0.0.7' },
          'doc-1',
          privateDoc(),
          DocumentAccessAction.DOWNLOAD,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(logs).toEqual([
        expect.objectContaining({
          documentId: 'doc-1',
          action: 'DOWNLOAD',
          allowed: false,
          reason: 'denied',
          userId: 'u1',
          ip: '10.0.0.7',
        }),
      ]);
    });

    it('logs an allowed download with the reason it was granted', async () => {
      const { service, logs } = setup({ users: [row] });
      await service.authorize(
        { user: { sub: 'u1', roles: [] } },
        'doc-2',
        privateDoc({ organizationId: 'org-a' }),
        DocumentAccessAction.DOWNLOAD,
        'ev-1',
      );
      expect(logs[0]).toMatchObject({
        allowed: true,
        reason: 'organization',
        evidenceId: 'ev-1',
      });
    });

    it('does not fail the request when the log cannot be written', async () => {
      const { service, prisma } = setup({ users: [row] });
      prisma.documentAccessLog.create.mockRejectedValueOnce(new Error('db'));
      await expect(
        service.authorize(
          { user: { sub: 'u1', roles: [] } },
          'doc-3',
          privateDoc({ organizationId: 'org-a' }),
          DocumentAccessAction.VIEW,
        ),
      ).resolves.toMatchObject({ userId: 'u1' });
    });

    it('lets regulators read the access log but not delete', async () => {
      const { service } = setup({
        users: [{ ...row, roles: ['REGULATOR'], organizationId: null }],
      });
      const ctx = { user: { sub: 'u1', roles: [] } };
      await expect(
        service.authorize(
          ctx,
          'd',
          privateDoc(),
          DocumentAccessAction.AUDIT_READ,
        ),
      ).resolves.toBeDefined();
      await expect(
        service.authorize(ctx, 'd', privateDoc(), DocumentAccessAction.DELETE),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('list filters', () => {
    it('applies no filter for oversight and anonymous dev', async () => {
      const { service } = setup();
      expect(
        await service.readableDocumentsWhere(actor({ roles: ['REGULATOR'] })),
      ).toBeUndefined();
      expect(
        await service.readableDocumentsWhere(actor({ anonymousDev: true })),
      ).toBeUndefined();
    });

    it('limits everyone else to public, own, organisation and lot documents', async () => {
      const { service } = setup();
      const where = await service.readableDocumentsWhere(actor());
      expect(where?.OR).toEqual(
        expect.arrayContaining([
          { visibility: StorageVisibility.PUBLIC },
          { uploadedById: 'u1' },
          { organizationId: 'org-a' },
          expect.objectContaining({ lot: expect.any(Object) }),
        ]),
      );
    });
  });

  describe('assertCanAttach', () => {
    it('stops uploads into another organisation or a foreign lot', async () => {
      const { service } = setup({ participatingLots: ['lot-1'] });
      await expect(
        service.assertCanAttach(actor(), { organizationId: 'org-b' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.assertCanAttach(actor(), { lotId: 'lot-2' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.assertCanAttach(actor(), {
          organizationId: 'org-a',
          lotId: 'lot-1',
        }),
      ).resolves.toBeUndefined();
    });
  });
});
