import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ParticipantRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateRoleRequestDto,
  DecideRoleRequestDto,
} from './dto/role-request.dto.js';

const PORTAL_TO_ENUM_ROLE: Record<string, ParticipantRole> = {
  buyer: ParticipantRole.BUYER,
  consumer: ParticipantRole.BUYER,
  miner: ParticipantRole.MINER,
  trader: ParticipantRole.BUYER,
  transporter: ParticipantRole.TRANSPORTER,
  warehouse: ParticipantRole.WAREHOUSE,
  processor: ParticipantRole.PROCESSOR,
  refinery: ParticipantRole.REFINERY,
  exporter: ParticipantRole.CUSTOMS,
  insurer: ParticipantRole.INSURER,
  compliance: ParticipantRole.AUDITOR,
  regulator: ParticipantRole.REGULATOR,
  inspector: ParticipantRole.INSPECTOR,
  financier: ParticipantRole.FINANCIER,
};

@Injectable()
export class RoleRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateRoleRequestDto) {
    return this.prisma.roleRequest.create({
      data: {
        walletAddress: dto.walletAddress.toLowerCase(),
        role: dto.role,
        orgName: dto.orgName,
        email: dto.email.toLowerCase(),
        docs: dto.docs ?? [],
        details: (dto.details ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  }

  findAll(filters?: { walletAddress?: string; status?: ApprovalStatus }) {
    return this.prisma.roleRequest.findMany({
      where: {
        walletAddress: filters?.walletAddress?.toLowerCase(),
        status: filters?.status,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async decide(id: string, dto: DecideRoleRequestDto) {
    const req = await this.prisma.roleRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException(`Role request ${id} not found`);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.roleRequest.update({
        where: { id },
        data: {
          status: dto.status,
          decidedBy: dto.decidedBy,
          decidedAt: new Date(),
        },
      });

      if (dto.status === ApprovalStatus.APPROVED) {
        const mappedRole =
          PORTAL_TO_ENUM_ROLE[req.role.toLowerCase()] ?? ParticipantRole.MINER;
        const existingUser = await tx.user.findUnique({
          where: { walletAddress: req.walletAddress },
        });
        if (existingUser) {
          const nextRoles = Array.from(
            new Set([...existingUser.roles, mappedRole]),
          );
          await tx.user.update({
            where: { id: existingUser.id },
            data: { roles: nextRoles },
          });
        } else {
          await tx.user.create({
            data: {
              walletAddress: req.walletAddress,
              email: req.email,
              fullName: req.orgName,
              roles: [mappedRole],
            },
          });
        }
      }

      return updated;
    });
  }
}
