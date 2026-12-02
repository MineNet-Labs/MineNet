import { Injectable, NotFoundException } from '@nestjs/common';
import { LotStatus, OrgStatus, SiteStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NaturalLanguageSearchDto } from './dto/ai.dto.js';

const KNOWN_MINERALS = [
  'Gold',
  'Coltan',
  'Tantalum',
  'Tin',
  'Cassiterite',
  'Wolframite',
  'Cobalt',
  'Lithium',
];

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Parses plain-language buyer queries into structured filters and ranks matching lots.
   * Advisory only — never modifies state.
   */
  async naturalLanguageSearch(dto: NaturalLanguageSearchDto) {
    const q = dto.query.trim();
    const lower = q.toLowerCase();

    const mineralType = KNOWN_MINERALS.find((m) =>
      lower.includes(m.toLowerCase()),
    );

    const kgMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilograms?)/);
    const tonMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:t|tonnes?|tons?)/);
    const minQuantityKg = kgMatch
      ? Number(kgMatch[1])
      : tonMatch
        ? Number(tonMatch[1]) * 1000
        : undefined;

    const gradeMatch = lower.match(/(\d+(?:\.\d+)?)\s*%/);
    const minGradePct = gradeMatch ? Number(gradeMatch[1]) : undefined;

    const verifiedOnly =
      lower.includes('verified') ||
      lower.includes('inspected') ||
      lower.includes('conflict-free') ||
      lower.includes('certified');

    const lots = await this.prisma.mineralLot.findMany({
      where: {
        mineralType: mineralType
          ? { equals: mineralType, mode: 'insensitive' }
          : undefined,
        status: verifiedOnly ? LotStatus.INSPECTED : undefined,
        regulatorHold: false,
        quantityGrams:
          minQuantityKg !== undefined
            ? { gte: BigInt(Math.round(minQuantityKg * 1000)) }
            : undefined,
        gradePct: minGradePct !== undefined ? { gte: minGradePct } : undefined,
      },
      include: {
        organization: { select: { id: true, name: true, status: true } },
        site: { select: { id: true, code: true, name: true, district: true } },
        listings: { where: { status: 'ACTIVE' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: dto.limit ?? 10,
    });

    const results = lots.map((l) => ({
      id: l.id,
      lotCode: l.lotCode,
      mineralType: l.mineralType,
      quantityKg: Math.round((Number(l.quantityGrams) / 1000) * 1000) / 1000,
      gradePct: l.gradePct,
      status: l.status,
      organization: l.organization.name,
      site: l.site?.name ?? null,
      district: l.site?.district ?? null,
      activeListing: l.listings[0] ?? null,
    }));

    return {
      advisory: true,
      query: q,
      parsedFilters: {
        mineralType: mineralType ?? null,
        minQuantityKg: minQuantityKg ?? null,
        minGradePct: minGradePct ?? null,
        verifiedOnly,
      },
      total: results.length,
      results,
    };
  }

  /** Produces a plain-language buyer journey summary of a lot's passport history. */
  async getLotJourneySummary(lotId: string) {
    const lot = await this.prisma.mineralLot.findUnique({
      where: { id: lotId },
      include: {
        organization: { select: { name: true, status: true, licenceNumber: true } },
        site: { select: { name: true, district: true, licence: true } },
        events: { orderBy: { occurredAt: 'asc' } },
        inspections: { orderBy: { submittedAt: 'desc' }, take: 1 },
        transfers: { orderBy: { createdAt: 'desc' }, take: 1 },
        escrows: { orderBy: { lockedAt: 'desc' }, take: 1 },
        policies: { where: { status: 'ACTIVE' } },
        loans: { where: { status: 'ACTIVE' } },
      },
    });
    if (!lot) throw new NotFoundException(`Mineral lot ${lotId} not found`);

    const qtyKg = Math.round((Number(lot.quantityGrams) / 1000) * 1000) / 1000;
    const latestInspection = lot.inspections[0];
    const latestTransfer = lot.transfers[0];
    const activeEscrow = lot.escrows[0];

    const sentences: string[] = [
      `Lot ${lot.lotCode} is ${qtyKg.toLocaleString()} kg of ${lot.mineralType}${lot.gradePct !== null ? ` (${lot.gradePct}% grade)` : ''} registered by ${lot.organization.name}${lot.site ? ` at ${lot.site.name} (${lot.site.district})` : ''}.`,
      latestInspection
        ? `Inspection ${latestInspection.code} is ${latestInspection.status.toLowerCase()}${latestInspection.measuredGradePct !== null ? ` with measured grade ${latestInspection.measuredGradePct}%` : ''}.`
        : 'No formal inspection has been recorded yet.',
      latestTransfer
        ? `Current custody transfer ${latestTransfer.code} (${latestTransfer.partyName}) is ${latestTransfer.status.toLowerCase().replace('_', ' ')} (${latestTransfer.fromLocation} -> ${latestTransfer.toLocation}).`
        : 'The lot remains in custody at the originating mine site.',
      lot.policies.length > 0
        ? `Covered by ${lot.policies.length} active insurance policy(ies).`
        : 'Not currently covered by an active insurance policy.',
      lot.loans.length > 0
        ? `Carries an active financing lien (${lot.loans[0].code}).`
        : 'Free of active financing liens.',
      activeEscrow
        ? `Trade settlement escrow ${activeEscrow.code} (${activeEscrow.currency} ${activeEscrow.amount.toLocaleString()}) is ${activeEscrow.status.toLowerCase()}.`
        : 'No trade escrow has been locked yet.',
    ];

    if (lot.regulatorHold || lot.openFlags > 0) {
      sentences.push(
        `Compliance alert: ${lot.regulatorHold ? 'under regulator hold' : `${lot.openFlags} open compliance flag(s)`}.`,
      );
    }

    return {
      advisory: true,
      lotId: lot.id,
      lotCode: lot.lotCode,
      status: lot.status,
      eventCount: lot.events.length,
      summary: sentences.join(' '),
      highlights: sentences,
    };
  }

  /** Compliance assistant telling operators what is still missing before listing or exporting. */
  async getLotComplianceAssistant(lotId: string) {
    const lot = await this.prisma.mineralLot.findUnique({
      where: { id: lotId },
      include: {
        organization: true,
        site: true,
        documents: true,
        listings: { where: { status: { in: ['ACTIVE', 'SOLD'] } } },
        loans: { where: { status: 'ACTIVE' } },
      },
    });
    if (!lot) throw new NotFoundException(`Mineral lot ${lotId} not found`);

    const now = Date.now();
    const orgValid =
      lot.organization.status === OrgStatus.VALIDATED &&
      (!lot.organization.licenceExpiryAt ||
        lot.organization.licenceExpiryAt.getTime() > now);
    const siteValid =
      !!lot.site &&
      lot.site.status === SiteStatus.ACTIVE &&
      lot.site.licenceExpiry.getTime() > now;
    const inspected = lot.status === LotStatus.INSPECTED;
    const hasCert = lot.documents.some(
      (d) =>
        d.docType.toLowerCase().includes('cert') ||
        d.docType.toLowerCase().includes('assay'),
    );
    const unfrozen = !lot.regulatorHold && lot.openFlags === 0;
    const availableToList = lot.listings.length === 0;

    const checks = [
      {
        label: 'Organization validated by regulator',
        ok: orgValid,
        nextAction: orgValid
          ? null
          : 'Await regulator validation or renew expired organization licence',
      },
      {
        label: 'Mine site active with valid licence',
        ok: siteValid,
        nextAction: siteValid
          ? null
          : 'Ensure originating mine site is ACTIVE and its licence is unexpired',
      },
      {
        label: 'Lot inspected and verified',
        ok: inspected,
        nextAction: inspected
          ? null
          : 'Request and complete an independent assay inspection',
      },
      {
        label: 'Certificate or assay document uploaded',
        ok: hasCert,
        nextAction: hasCert
          ? null
          : 'Upload an assay report or conflict-free certificate via /api/v1/documents/upload',
      },
      {
        label: 'No regulator hold or open flags',
        ok: unfrozen,
        nextAction: unfrozen
          ? null
          : 'Resolve open compliance flags / regulator hold before trading',
      },
      {
        label: 'Not already listed or sold',
        ok: availableToList,
        nextAction: availableToList ? null : 'Lot already has an active or sold listing',
      },
    ];

    const pendingActions = checks
      .filter((c) => !c.ok && c.nextAction)
      .map((c) => c.nextAction as string);

    return {
      advisory: true,
      lotId: lot.id,
      lotCode: lot.lotCode,
      readyToList: pendingActions.length === 0,
      hasActiveLien: lot.loans.length > 0,
      checks,
      pendingActions,
    };
  }

  /** Ranks lots by explainable compliance & operational risk score for auditors. */
  async getAuditorRiskRanking(limit = 20) {
    const now = Date.now();
    const [lots, discrepancyShipments] = await Promise.all([
      this.prisma.mineralLot.findMany({
        include: {
          organization: { select: { name: true, status: true, licenceExpiryAt: true } },
          site: { select: { name: true, licenceExpiry: true } },
          loans: { where: { status: 'ACTIVE' } },
          claims: { where: { status: 'FILED' } },
        },
      }),
      this.prisma.shipment.findMany({
        where: { status: 'DISCREPANCY' },
        select: { lotCode: true },
      }),
    ]);

    const discrepancyCodes = new Set(discrepancyShipments.map((s) => s.lotCode));

    const ranked = lots
      .map((lot) => {
        let score = 0;
        const reasons: string[] = [];

        if (lot.regulatorHold) {
          score += 45;
          reasons.push('Under regulator freeze/hold');
        }
        if (lot.openFlags > 0) {
          score += Math.min(40, lot.openFlags * 20);
          reasons.push(`${lot.openFlags} open compliance flag(s)`);
        }
        if (discrepancyCodes.has(lot.lotCode)) {
          score += 30;
          reasons.push('Associated shipment has a weight discrepancy');
        }
        if (lot.site && lot.site.licenceExpiry.getTime() < now) {
          score += 25;
          reasons.push(`Site licence expired (${lot.site.name})`);
        }
        if (lot.status === LotStatus.REJECTED) {
          score += 20;
          reasons.push('Failed inspection');
        } else if (lot.status === LotStatus.REGISTERED) {
          score += 10;
          reasons.push('Not yet inspected');
        }
        if (lot.claims.length > 0) {
          score += 15;
          reasons.push(`${lot.claims.length} open insurance claim(s)`);
        }
        if (lot.loans.length > 0) {
          score += 10;
          reasons.push('Active financing lien');
        }

        const riskScore = Math.min(100, score);
        const riskLevel =
          riskScore >= 50 ? 'HIGH' : riskScore >= 20 ? 'MEDIUM' : 'LOW';

        return {
          lotId: lot.id,
          lotCode: lot.lotCode,
          mineralType: lot.mineralType,
          organization: lot.organization.name,
          status: lot.status,
          riskScore,
          riskLevel,
          reasons,
        };
      })
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, limit);

    return {
      advisory: true,
      generatedAt: new Date().toISOString(),
      totalEvaluated: lots.length,
      ranked,
    };
  }
}
