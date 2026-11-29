import { Injectable } from '@nestjs/common';
import {
  ClaimStatus,
  EscrowStatus,
  IncidentStatus,
  InspectionStatus,
  LoanStatus,
  LotStatus,
  PolicyStatus,
  WorkerStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary(organizationId?: string) {
    const lotWhere = organizationId ? { organizationId } : undefined;
    const [
      totalLots,
      inspectedLots,
      pendingInspections,
      activeListings,
      lockedEscrows,
      releasedEscrows,
      activePolicies,
      openClaims,
      activeLoans,
      activeWorkers,
      openIncidents,
    ] = await Promise.all([
      this.prisma.mineralLot.count({ where: lotWhere }),
      this.prisma.mineralLot.count({
        where: { ...lotWhere, status: LotStatus.INSPECTED },
      }),
      this.prisma.inspection.count({
        where: { status: InspectionStatus.PENDING },
      }),
      this.prisma.listing.count({
        where: { organizationId, status: 'ACTIVE' },
      }),
      this.prisma.escrow.aggregate({
        where: { status: EscrowStatus.LOCKED },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.escrow.aggregate({
        where: { status: EscrowStatus.RELEASED },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.insurancePolicy.count({
        where: { status: PolicyStatus.ACTIVE },
      }),
      this.prisma.insuranceClaim.count({
        where: { status: ClaimStatus.FILED },
      }),
      this.prisma.loan.aggregate({
        where: { status: LoanStatus.ACTIVE },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.worker.count({
        where: { organizationId, status: WorkerStatus.ACTIVE },
      }),
      this.prisma.safetyIncident.count({
        where: { status: { not: IncidentStatus.RESOLVED } },
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      lots: { total: totalLots, inspected: inspectedLots },
      inspections: { pending: pendingInspections },
      marketplace: { activeListings },
      escrow: {
        lockedCount: lockedEscrows._count,
        lockedAmount: lockedEscrows._sum.amount ?? 0,
        releasedCount: releasedEscrows._count,
        releasedAmount: releasedEscrows._sum.amount ?? 0,
      },
      insurance: { activePolicies, openClaims },
      financing: {
        activeLoanCount: activeLoans._count,
        activeLoanAmount: activeLoans._sum.amount ?? 0,
      },
      workforce: { activeWorkers, openIncidents },
    };
  }

  async exportLotsCsv(organizationId?: string): Promise<string> {
    const lots = await this.prisma.mineralLot.findMany({
      where: organizationId ? { organizationId } : undefined,
      include: {
        organization: { select: { name: true } },
        site: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const header =
      'lotCode,mineralType,quantityKg,gradePct,status,regulatorHold,organization,site,createdAt';
    const rows = lots.map((l) =>
      [
        l.lotCode,
        l.mineralType,
        (Number(l.quantityGrams) / 1000).toFixed(3),
        l.gradePct ?? '',
        l.status,
        l.regulatorHold,
        `"${l.organization.name.replace(/"/g, '""')}"`,
        `"${(l.site?.name ?? '').replace(/"/g, '""')}"`,
        l.createdAt.toISOString(),
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }

  /** Real-time anomaly flags powering AnomalyCard across Miner, Insurer & Supply portals. */
  async getAnomalies(organizationId?: string) {
    const now = Date.now();
    const soon = now + 60 * 86_400_000;

    const [sites, flaggedLots, discrepancyShipments, openIncidents] =
      await Promise.all([
        this.prisma.mineSite.findMany({
          where: organizationId ? { organizationId } : undefined,
        }),
        this.prisma.mineralLot.findMany({
          where: {
            ...(organizationId ? { organizationId } : {}),
            OR: [{ regulatorHold: true }, { openFlags: { gt: 0 } }],
          },
        }),
        this.prisma.shipment.findMany({
          where: { status: { in: ['DISCREPANCY', 'DELAYED'] } },
        }),
        this.prisma.safetyIncident.findMany({
          where: {
            status: { not: IncidentStatus.RESOLVED },
            severity: { in: ['HIGH', 'CRITICAL'] },
          },
          include: { site: { select: { name: true } } },
        }),
      ]);

    const flags: Array<{
      severity: 'high' | 'medium';
      category: string;
      title: string;
      detail: string;
      href: string;
    }> = [];

    for (const site of sites) {
      const exp = site.licenceExpiry.getTime();
      if (exp < now) {
        flags.push({
          severity: 'high',
          category: 'licence',
          title: `Site licence expired: ${site.name}`,
          detail: `Licence ${site.licence} expired on ${site.licenceExpiry.toISOString().slice(0, 10)}`,
          href: '/miner/licence',
        });
      } else if (exp <= soon) {
        flags.push({
          severity: 'medium',
          category: 'licence',
          title: `Site licence expiring soon: ${site.name}`,
          detail: `Licence ${site.licence} expires on ${site.licenceExpiry.toISOString().slice(0, 10)}`,
          href: '/miner/licence',
        });
      }
    }

    for (const lot of flaggedLots) {
      flags.push({
        severity: 'high',
        category: 'lot',
        title: `Lot ${lot.lotCode} requires compliance review`,
        detail: lot.regulatorHold
          ? 'Lot is currently under regulator hold'
          : `${lot.openFlags} open compliance flag(s)`,
        href: `/miner/mineral-lots/${lot.lotCode}`,
      });
    }

    for (const s of discrepancyShipments) {
      flags.push({
        severity: s.status === 'DISCREPANCY' ? 'high' : 'medium',
        category: 'shipment',
        title: `Shipment ${s.code}: ${s.status.toLowerCase()}`,
        detail:
          s.note ??
          `${s.mineralType} (${s.origin} -> ${s.destination})`,
        href: `/supply/shipments/${s.code}`,
      });
    }

    for (const inc of openIncidents) {
      flags.push({
        severity: 'high',
        category: 'incident',
        title: `${inc.severity} incident at ${inc.site.name}: ${inc.title}`,
        detail: inc.description,
        href: '/miner/incidents',
      });
    }

    return {
      generatedAt: new Date().toISOString(),
      total: flags.length,
      flags,
    };
  }
}
