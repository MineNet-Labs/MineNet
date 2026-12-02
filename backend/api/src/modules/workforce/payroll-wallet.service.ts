import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class PayrollWalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreate(organizationId: string) {
    return this.prisma.payrollWallet.upsert({
      where: { organizationId },
      update: {},
      create: { organizationId, balanceRwf: 0, autoPay: false, payDay: 28 },
      include: { fundings: { orderBy: { fundedAt: 'desc' } } },
    });
  }

  async updateSettings(
    organizationId: string,
    dto: { autoPay?: boolean; payDay?: number },
  ) {
    await this.getOrCreate(organizationId);
    return this.prisma.payrollWallet.update({
      where: { organizationId },
      data: {
        ...(dto.autoPay !== undefined ? { autoPay: dto.autoPay } : {}),
        ...(dto.payDay !== undefined ? { payDay: dto.payDay } : {}),
      },
      include: { fundings: { orderBy: { fundedAt: 'desc' } } },
    });
  }

  async fund(
    organizationId: string,
    dto: { amountRwf: number; source: string; txHash?: string },
  ) {
    const wallet = await this.getOrCreate(organizationId);
    const count = await this.prisma.walletFunding.count();
    const code = `FND-${String(count + 1).padStart(4, '0')}`;

    return this.prisma.$transaction(async (tx) => {
      await tx.walletFunding.create({
        data: {
          code,
          walletId: wallet.id,
          amountRwf: dto.amountRwf,
          source: dto.source,
          txHash: dto.txHash,
        },
      });

      return tx.payrollWallet.update({
        where: { id: wallet.id },
        data: { balanceRwf: { increment: dto.amountRwf } },
        include: { fundings: { orderBy: { fundedAt: 'desc' } } },
      });
    });
  }
}
