import {
  ForbiddenException,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type Document,
  DocumentAccessAction,
  type Evidence,
  OfferStatus,
  ParticipantRole,
  type Prisma,
  StorageVisibility,
} from '@prisma/client';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LotLinks, disclosureClass } from './lot-disclosure.js';
import type { JwtUserPayload } from '../auth/guards/jwt-auth.guard.js';

/*
 * Who may open a stored document.
 *
 * Private files are encrypted before they reach IPFS, so the CID alone is
 * useless: the only way to the plaintext is through this API, and this
 * service is the gate. Each check reads the user from the database (not the
 * token claims), so a suspension or an organisation change takes effect at
 * once, and every decision, allowed or refused, goes to DocumentAccessLog.
 *
 * Read access (view, preview, download), first match wins:
 *   public          visibility PUBLIC
 *   oversight       ADMIN, REGULATOR, AUDITOR
 *   uploader        the user who uploaded it
 *   organization    a member of the owning organisation
 *   lot-participant the document's lot is owned by the user's organisation, or
 *                   the user's wallet is its owner / custodian, an inspector on
 *                   it, a custody-transfer party, an escrow buyer or the buyer
 *                   of an accepted offer
 *   customs         CUSTOMS, for documents attached to a lot
 *
 * Evidence bundles (and their files) are further split by what they prove,
 * see lot-disclosure.ts. Lots are found on-chain through the anchor:
 *   lot-disclosure  a lot's buyer-facing records (registration, QC,
 *                   inspections, certificates, listing terms…): any licensed
 *                   buyer (BUYER, REFINERY, PROCESSOR) and the lot's parties
 *   lot-participant custody records: the lot's on-chain owner, custodian,
 *                   escrow buyer or pending handover recipient; CUSTOMS
 *   (company-private kinds — licences, sites, staff, payroll, loans… — never
 *   go past the uploader, their company and oversight, even on a lot.)
 *
 * Manage access (delete, re-pin): ADMIN, the uploader, or a member of the
 * owning organisation. The access log: those, plus REGULATOR and AUDITOR.
 *
 * With AUTH_ENABLED=false and no token (local development) every request is
 * let through as "auth-disabled" and still logged.
 */

export type AccessReason =
  | 'public'
  | 'oversight'
  | 'uploader'
  | 'organization'
  | 'lot-participant'
  | 'lot-disclosure'
  | 'customs'
  | 'auth-disabled';

export type Actor = {
  userId: string | null;
  roles: string[];
  organizationId: string | null;
  wallet: string | null;
  /** True when auth is switched off and nobody is signed in (local dev). */
  anonymousDev: boolean;
};

/** What the policy needs from a Document or an Evidence bundle. */
export type AccessTarget = {
  visibility: StorageVisibility;
  organizationId: string | null;
  lotId: string | null;
  ownerUserId: string | null;
  /** Evidence kind and anchor: set for evidence bundles and their files. */
  kind?: string;
  anchor?: string;
  /** Wallet that stored the bundle (for an on-chain same-company check). */
  ownerWallet?: string | null;
};

export const documentTarget = (doc: Document): AccessTarget => ({
  visibility: doc.visibility,
  organizationId: doc.organizationId,
  lotId: doc.lotId,
  ownerUserId: doc.uploadedById,
});

export const evidenceTarget = (e: Evidence): AccessTarget => ({
  visibility: e.visibility,
  organizationId: e.organizationId,
  lotId: e.lotId,
  ownerUserId: e.createdById,
  kind: e.kind,
  anchor: e.anchorHash,
  ownerWallet: /^0x[0-9a-fA-F]{40}$/.test(e.createdBy ?? '')
    ? e.createdBy
    : null,
});

/** A file read through its evidence bundle: the bundle's kind decides who may see it. */
export const fileInEvidenceTarget = (
  doc: Document,
  e: Evidence,
): AccessTarget => ({
  ...documentTarget(doc),
  kind: e.kind,
  anchor: e.anchorHash,
  ownerWallet: evidenceTarget(e).ownerWallet,
});

export type AccessContext = {
  user?: JwtUserPayload;
  ip?: string;
  userAgent?: string;
};

export type AuthedRequest = Request & { user?: JwtUserPayload };

const LICENSED_BUYERS: string[] = [
  ParticipantRole.BUYER,
  ParticipantRole.REFINERY,
  ParticipantRole.PROCESSOR,
];

const OVERSIGHT_ROLES: string[] = [
  ParticipantRole.ADMIN,
  ParticipantRole.REGULATOR,
  ParticipantRole.AUDITOR,
];

export function accessContextOf(req: AuthedRequest): AccessContext {
  const ua = req.headers?.['user-agent'];
  return {
    user: req.user,
    ip: req.ip,
    userAgent: typeof ua === 'string' ? ua.slice(0, 512) : undefined,
  };
}

@Injectable()
export class DocumentAccessService {
  private readonly logger = new Logger(DocumentAccessService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly links?: LotLinks,
  ) {}

  private get authEnabled() {
    return process.env.AUTH_ENABLED === 'true';
  }

  /** Builds the actor from the database row behind the token. */
  async actor(ctx: AccessContext): Promise<Actor> {
    const user = ctx.user;
    if (!user) {
      if (this.authEnabled) throw new UnauthorizedException('Sign in first');
      return {
        userId: null,
        roles: [],
        organizationId: null,
        wallet: null,
        anonymousDev: true,
      };
    }
    // x-dev-roles header (auth disabled only): roles but no database user.
    if (user.sub === 'dev-user' && !this.authEnabled) {
      return {
        userId: null,
        roles: user.roles ?? [],
        organizationId: null,
        wallet: null,
        anonymousDev: false,
      };
    }
    const row = await this.prisma.user.findUnique({
      where: { id: user.sub },
      select: {
        id: true,
        roles: true,
        organizationId: true,
        walletAddress: true,
        isSuspended: true,
      },
    });
    if (!row) throw new UnauthorizedException('Unknown user');
    if (row.isSuspended)
      throw new ForbiddenException('This account is suspended');
    return {
      userId: row.id,
      roles: row.roles,
      organizationId: row.organizationId,
      wallet: row.walletAddress,
      anonymousDev: false,
    };
  }

  isOversight(actor: Actor) {
    return actor.roles.some((r) => OVERSIGHT_ROLES.includes(r));
  }

  private isAdmin(actor: Actor) {
    return actor.roles.includes(ParticipantRole.ADMIN);
  }

  /** Lots the actor takes part in, as a MineralLot filter (null: none). */
  private lotParticipationWhere(
    actor: Actor,
  ): Prisma.MineralLotWhereInput | null {
    const or: Prisma.MineralLotWhereInput[] = [];
    if (actor.organizationId) or.push({ organizationId: actor.organizationId });
    if (actor.wallet) {
      const w = { equals: actor.wallet, mode: 'insensitive' as const };
      or.push(
        { ownerWallet: w },
        { custodianWallet: w },
        { inspections: { some: { inspectorWallet: w } } },
        { transfers: { some: { partyWallet: w } } },
        { escrows: { some: { buyerWallet: w } } },
        {
          offers: {
            some: { buyerWallet: w, status: OfferStatus.ACCEPTED },
          },
        },
      );
    }
    return or.length ? { OR: or } : null;
  }

  private async participatesInLot(actor: Actor, lotId: string) {
    const where = this.lotParticipationWhere(actor);
    if (!where) return false;
    const hit = await this.prisma.mineralLot.findFirst({
      where: { AND: [{ id: lotId }, where] },
      select: { id: true },
    });
    return hit !== null;
  }

  /** Why the actor may read the target, or null. */
  async readReason(
    actor: Actor,
    target: AccessTarget,
  ): Promise<AccessReason | null> {
    if (actor.anonymousDev) return 'auth-disabled';
    if (target.visibility === StorageVisibility.PUBLIC) return 'public';
    if (this.isOversight(actor)) return 'oversight';
    if (actor.userId && target.ownerUserId === actor.userId) return 'uploader';
    if (
      actor.organizationId &&
      target.organizationId === actor.organizationId
    ) {
      return 'organization';
    }
    if (target.kind && target.anchor) return this.evidenceReason(actor, target);
    if (target.lotId) {
      if (await this.participatesInLot(actor, target.lotId))
        return 'lot-participant';
      if (actor.roles.includes(ParticipantRole.CUSTOMS)) return 'customs';
    }
    return null;
  }

  /**
   * Past public/oversight/uploader/company: an evidence bundle is opened by
   * what it proves and the lots it was recorded against on-chain.
   */
  private async evidenceReason(
    actor: Actor,
    target: AccessTarget,
  ): Promise<AccessReason | null> {
    if (
      actor.wallet &&
      target.ownerWallet &&
      (await this.links?.sameCompany(actor.wallet, target.ownerWallet))
    )
      return 'organization';
    const cls = disclosureClass(target.kind!);
    if (cls === 'private' || !this.links) return null;
    const lots = await this.links.lotsOfAnchor(target.anchor!);
    if (!lots.length) return null;
    if (
      cls === 'disclosure' &&
      LICENSED_BUYERS.some((r) => actor.roles.includes(r))
    )
      return 'lot-disclosure';
    if (actor.roles.includes(ParticipantRole.CUSTOMS)) return 'customs';
    if (actor.wallet && (await this.links.isParty(actor.wallet, lots)))
      return 'lot-participant';
    return null;
  }

  /** Why the actor may delete / re-pin / audit the target, or null. */
  manageReason(actor: Actor, target: AccessTarget): AccessReason | null {
    if (actor.anonymousDev) return 'auth-disabled';
    if (this.isAdmin(actor)) return 'oversight';
    if (actor.userId && target.ownerUserId === actor.userId) return 'uploader';
    if (
      actor.organizationId &&
      target.organizationId === actor.organizationId
    ) {
      return 'organization';
    }
    return null;
  }

  /**
   * Checks and logs one access to a document. Throws 403 when refused; the
   * refusal is logged too.
   */
  async authorize(
    ctx: AccessContext,
    documentId: string,
    target: AccessTarget,
    action: DocumentAccessAction,
    evidenceId?: string,
  ): Promise<Actor> {
    const actor = await this.actor(ctx);
    let reason: AccessReason | null;
    if (
      action === DocumentAccessAction.VIEW ||
      action === DocumentAccessAction.PREVIEW ||
      action === DocumentAccessAction.DOWNLOAD
    ) {
      reason = await this.readReason(actor, target);
    } else if (action === DocumentAccessAction.AUDIT_READ) {
      // Regulators and auditors read access logs; they don't delete files.
      reason = this.isOversight(actor)
        ? 'oversight'
        : this.manageReason(actor, target);
    } else {
      reason = this.manageReason(actor, target);
    }
    await this.log(ctx, actor, {
      documentId,
      evidenceId,
      action,
      allowed: reason !== null,
      reason: reason ?? 'denied',
    });
    if (!reason) {
      throw new ForbiddenException('You do not have access to this document');
    }
    return actor;
  }

  /**
   * A Document filter limited to what the actor can read (undefined: no limit).
   * Mirrors readReason so lists never show what a download would refuse.
   */
  async readableDocumentsWhere(
    actor: Actor,
  ): Promise<Prisma.DocumentWhereInput | undefined> {
    if (actor.anonymousDev || this.isOversight(actor)) return undefined;
    const or: Prisma.DocumentWhereInput[] = [
      { visibility: StorageVisibility.PUBLIC },
    ];
    if (actor.userId) or.push({ uploadedById: actor.userId });
    if (actor.organizationId) or.push({ organizationId: actor.organizationId });
    if (actor.roles.includes(ParticipantRole.CUSTOMS)) {
      or.push({ lotId: { not: null } });
    } else {
      const lots = this.lotParticipationWhere(actor);
      if (lots) or.push({ lot: lots });
    }
    return { OR: or };
  }

  /** Same as readableDocumentsWhere, for Evidence bundles. */
  async readableEvidenceWhere(
    actor: Actor,
  ): Promise<Prisma.EvidenceWhereInput | undefined> {
    if (actor.anonymousDev || this.isOversight(actor)) return undefined;
    const or: Prisma.EvidenceWhereInput[] = [
      { visibility: StorageVisibility.PUBLIC },
    ];
    if (actor.userId) or.push({ createdById: actor.userId });
    if (actor.organizationId) or.push({ organizationId: actor.organizationId });
    if (actor.roles.includes(ParticipantRole.CUSTOMS)) {
      or.push({ lotId: { not: null } });
    } else {
      const lots = this.lotParticipationWhere(actor);
      if (lots) {
        // Evidence.lotId has no relation, so resolve the lot ids first.
        const ids = await this.prisma.mineralLot.findMany({
          where: lots,
          select: { id: true },
        });
        if (ids.length) or.push({ lotId: { in: ids.map((l) => l.id) } });
      }
    }
    return { OR: or };
  }

  /**
   * Upload / bundling guard: a signed-in user may only attach files to their
   * own organisation or to lots they take part in (ADMIN: anywhere).
   */
  async assertCanAttach(
    actor: Actor,
    target: { organizationId?: string | null; lotId?: string | null },
  ) {
    if (actor.anonymousDev || this.isAdmin(actor)) return;
    if (
      target.organizationId &&
      target.organizationId !== actor.organizationId
    ) {
      throw new ForbiddenException(
        'You can only attach documents to your own organisation',
      );
    }
    if (target.lotId && !(await this.participatesInLot(actor, target.lotId))) {
      throw new ForbiddenException(
        'You can only attach documents to lots you take part in',
      );
    }
  }

  /** The audit trail of one document, newest first. */
  async history(documentId: string, take = 200) {
    return this.prisma.documentAccessLog.findMany({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  /** Audit logging must never break the request it describes. */
  private async log(
    ctx: AccessContext,
    actor: Actor,
    entry: {
      documentId: string;
      evidenceId?: string;
      action: DocumentAccessAction;
      allowed: boolean;
      reason: string;
    },
  ) {
    try {
      await this.prisma.documentAccessLog.create({
        data: {
          ...entry,
          userId: actor.userId,
          organizationId: actor.organizationId,
          roles: actor.roles,
          ip: ctx.ip,
          userAgent: ctx.userAgent,
        },
      });
    } catch (err) {
      this.logger.error(
        `Could not write access log for document ${entry.documentId}: ${(err as Error).message}`,
      );
    }
    if (!entry.allowed) {
      this.logger.warn(
        `Refused ${entry.action} of document ${entry.documentId} to user ${actor.userId ?? 'anonymous'}`,
      );
    }
  }
}
