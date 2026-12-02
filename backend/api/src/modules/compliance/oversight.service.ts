import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AuditStatus,
  CaseStatus,
  ComplianceRating,
  FacilityStatus,
  Prisma,
  VerifyStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  AddCaseNoteDto,
  CompleteAuditDto,
  CreateAuditDto,
  CreateComplianceCaseDto,
  CreateFacilityDto,
  CreateVerificationDto,
  DecideVerificationDto,
  UpdateFacilityComplianceDto,
} from './dto/oversight.dto.js';

const DEFAULT_VERIFY_CHECKS = [
  { label: 'Issuer and signature match the register' },
  { label: 'Lot ID, weight and grade match the passport' },
  { label: 'Dates are valid and not expired' },
  { label: 'No duplicate submission for this lot' },
];

@Injectable()
export class OversightService {
  constructor(private readonly prisma: PrismaService) {}

  /* ------------------------------------------------------------ Facilities */

  async createFacility(dto: CreateFacilityDto) {
    const count = await this.prisma.facility.count();
    const code = `FAC-${String(count + 1).padStart(3, '0')}`;
    return this.prisma.facility.create({ data: { ...dto, code } });
  }

  findAllFacilities(filters?: {
    status?: FacilityStatus;
    compliance?: ComplianceRating;
  }) {
    return this.prisma.facility.findMany({
      where: { status: filters?.status, compliance: filters?.compliance },
      include: { _count: { select: { audits: true } } },
      orderBy: { code: 'asc' },
    });
  }

  async updateFacility(id: string, dto: UpdateFacilityComplianceDto) {
    const fac = await this.prisma.facility.findUnique({ where: { id } });
    if (!fac) throw new NotFoundException(`Facility ${id} not found`);
    return this.prisma.facility.update({ where: { id }, data: dto });
  }

  /* ----------------------------------------------------- Compliance Audits */

  async createAudit(dto: CreateAuditDto) {
    const fac = await this.prisma.facility.findUnique({
      where: { id: dto.facilityId },
    });
    if (!fac) throw new NotFoundException(`Facility ${dto.facilityId} not found`);

    const count = await this.prisma.complianceAudit.count();
    const year = new Date().getFullYear();
    const code = `AUD-${year}-${String(count + 1).padStart(4, '0')}`;

    return this.prisma.complianceAudit.create({
      data: {
        code,
        auditType: dto.auditType,
        facilityId: dto.facilityId,
        dueAt: new Date(dto.dueAt),
        priority: dto.priority,
        auditor: dto.auditor,
        status: AuditStatus.SCHEDULED,
      },
      include: { facility: { select: { id: true, code: true, name: true } } },
    });
  }

  findAllAudits(filters?: { facilityId?: string; status?: AuditStatus }) {
    return this.prisma.complianceAudit.findMany({
      where: { facilityId: filters?.facilityId, status: filters?.status },
      include: { facility: { select: { id: true, code: true, name: true } } },
      orderBy: { dueAt: 'desc' },
    });
  }

  async completeAudit(id: string, dto: CompleteAuditDto) {
    const audit = await this.prisma.complianceAudit.findUnique({
      where: { id },
    });
    if (!audit) throw new NotFoundException(`Compliance audit ${id} not found`);

    const now = new Date();
    const nextRating =
      dto.result === 'PASS'
        ? ComplianceRating.COMPLIANT
        : ComplianceRating.NON_COMPLIANT;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.complianceAudit.update({
        where: { id },
        data: {
          status: AuditStatus.COMPLETED,
          result: dto.result,
          findings: dto.findings,
          completedAt: now,
        },
        include: { facility: { select: { id: true, code: true, name: true } } },
      });

      await tx.facility.update({
        where: { id: audit.facilityId },
        data: {
          lastAuditAt: now,
          compliance: nextRating,
        },
      });

      return updated;
    });
  }

  /* ------------------------------------------------ Document Verifications */

  async createVerification(dto: CreateVerificationDto) {
    const count = await this.prisma.documentVerification.count();
    const year = new Date().getFullYear();
    const code = `VER-${year}-${String(count + 1).padStart(4, '0')}`;
    return this.prisma.documentVerification.create({
      data: {
        code,
        verifyType: dto.verifyType,
        ref: dto.ref,
        submittedBy: dto.submittedBy,
        priority: dto.priority,
        checks: DEFAULT_VERIFY_CHECKS as Prisma.InputJsonValue,
      },
    });
  }

  findAllVerifications(status?: VerifyStatus) {
    return this.prisma.documentVerification.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async decideVerification(id: string, dto: DecideVerificationDto) {
    const existing = await this.prisma.documentVerification.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Document verification ${id} not found`);
    }

    const updatedChecks =
      dto.checks ??
      DEFAULT_VERIFY_CHECKS.map((c) => ({
        ...c,
        ok: dto.status === VerifyStatus.APPROVED ? true : undefined,
      }));

    return this.prisma.documentVerification.update({
      where: { id },
      data: {
        status: dto.status,
        note: dto.note,
        checks: updatedChecks as Prisma.InputJsonValue,
        decidedAt:
          dto.status === VerifyStatus.APPROVED ||
          dto.status === VerifyStatus.REJECTED
            ? new Date()
            : null,
      },
    });
  }

  /* ------------------------------------------------------ Compliance Cases */

  async createCase(dto: CreateComplianceCaseDto) {
    const count = await this.prisma.complianceCase.count();
    const year = new Date().getFullYear();
    const code = `CC-${year}-${String(count + 1).padStart(4, '0')}`;
    const notes = dto.initialNote
      ? [
          {
            by: 'System',
            date: new Date().toISOString(),
            text: dto.initialNote,
          },
        ]
      : [];

    return this.prisma.complianceCase.create({
      data: {
        code,
        ref: dto.ref,
        issue: dto.issue,
        responsible: dto.responsible,
        severity: dto.severity,
        stage: dto.stage,
        notes: notes as Prisma.InputJsonValue,
      },
    });
  }

  findAllCases(status?: CaseStatus) {
    return this.prisma.complianceCase.findMany({
      where: { status },
      orderBy: { openedAt: 'desc' },
    });
  }

  async addCaseNote(id: string, dto: AddCaseNoteDto) {
    const existing = await this.prisma.complianceCase.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException(`Compliance case ${id} not found`);

    const currentNotes = Array.isArray(existing.notes)
      ? (existing.notes as Array<Record<string, unknown>>)
      : [];
    const nextNotes = [
      ...currentNotes,
      { by: dto.by, date: new Date().toISOString(), text: dto.text },
    ];

    return this.prisma.complianceCase.update({
      where: { id },
      data: { notes: nextNotes as Prisma.InputJsonValue },
    });
  }

  async updateCaseStatus(id: string, status: CaseStatus) {
    const existing = await this.prisma.complianceCase.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException(`Compliance case ${id} not found`);
    return this.prisma.complianceCase.update({
      where: { id },
      data: { status },
    });
  }
}
