import { Injectable, NotFoundException } from '@nestjs/common';
import {
  PaymentObligationState,
  Prisma,
  TradeContractStatus,
  TradeOrderStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreatePaymentObligationDto,
  CreateTradeContractDto,
  CreateTradeOrderDto,
  RaiseContractDisputeDto,
  RecordOrderDeliveryDto,
  RecordPaymentDto,
  SignTradeContractDto,
} from './dto/trade-ops.dto.js';

@Injectable()
export class TradeOpsService {
  constructor(private readonly prisma: PrismaService) {}

  /* ------------------------------------------------------ Trade Contracts */

  async createContract(dto: CreateTradeContractDto) {
    const count = await this.prisma.tradeContract.count();
    const year = new Date().getFullYear();
    const code = `CT-${year}-${String(count + 1).padStart(3, '0')}`;
    const events = [
      {
        date: new Date().toISOString(),
        text: `Draft contract ${code} created`,
        by: 'System',
      },
    ];

    return this.prisma.tradeContract.create({
      data: {
        code,
        contractType: dto.contractType,
        counterparty: dto.counterparty,
        mineralType: dto.mineralType,
        qtyKg: dto.qtyKg,
        totalUsd: dto.totalUsd,
        termEnds: new Date(dto.termEnds),
        paymentTerms: dto.paymentTerms,
        incoterm: dto.incoterm,
        offerId: dto.offerId,
        events: events as Prisma.InputJsonValue,
      },
    });
  }

  findAllContracts(status?: TradeContractStatus) {
    return this.prisma.tradeContract.findMany({
      where: { status },
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async signContract(id: string, dto: SignTradeContractDto) {
    const contract = await this.prisma.tradeContract.findUnique({
      where: { id },
    });
    if (!contract) throw new NotFoundException(`Trade contract ${id} not found`);

    const sellerSigned = dto.party === 'seller' ? true : contract.sellerSigned;
    const buyerSigned = dto.party === 'buyer' ? true : contract.buyerSigned;
    const nextStatus =
      sellerSigned && buyerSigned
        ? TradeContractStatus.ACTIVE
        : TradeContractStatus.AWAITING_SIGNATURES;

    const currentEvents = Array.isArray(contract.events)
      ? (contract.events as Array<Record<string, unknown>>)
      : [];
    const nextEvents = [
      ...currentEvents,
      {
        date: new Date().toISOString(),
        text: `Signed by ${dto.signedBy} (${dto.party})`,
        by: dto.signedBy,
      },
    ];

    return this.prisma.tradeContract.update({
      where: { id },
      data: {
        sellerSigned,
        buyerSigned,
        status: nextStatus,
        events: nextEvents as Prisma.InputJsonValue,
      },
    });
  }

  async disputeContract(id: string, dto: RaiseContractDisputeDto) {
    const contract = await this.prisma.tradeContract.findUnique({
      where: { id },
    });
    if (!contract) throw new NotFoundException(`Trade contract ${id} not found`);

    const currentEvents = Array.isArray(contract.events)
      ? (contract.events as Array<Record<string, unknown>>)
      : [];
    const nextEvents = [
      ...currentEvents,
      {
        date: new Date().toISOString(),
        text: `Dispute raised: ${dto.reason}`,
        by: dto.raisedBy,
      },
    ];

    return this.prisma.tradeContract.update({
      where: { id },
      data: {
        status: TradeContractStatus.DISPUTED,
        dispute: dto.reason,
        events: nextEvents as Prisma.InputJsonValue,
      },
    });
  }

  /* --------------------------------------------------------- Trade Orders */

  async createOrder(dto: CreateTradeOrderDto) {
    const contract = await this.prisma.tradeContract.findUnique({
      where: { id: dto.contractId },
    });
    if (!contract) {
      throw new NotFoundException(`Trade contract ${dto.contractId} not found`);
    }

    const count = await this.prisma.tradeOrder.count();
    const year = new Date().getFullYear();
    const code = `ORD-${year}-${String(count + 1).padStart(3, '0')}`;

    return this.prisma.tradeOrder.create({
      data: {
        code,
        contractId: dto.contractId,
        buyer: dto.buyer,
        mineralType: dto.mineralType,
        qtyKg: dto.qtyKg,
        totalUsd: dto.totalUsd,
        dueAt: new Date(dto.dueAt),
      },
      include: { contract: { select: { id: true, code: true } } },
    });
  }

  findAllOrders(status?: TradeOrderStatus) {
    return this.prisma.tradeOrder.findMany({
      where: { status },
      include: {
        contract: { select: { id: true, code: true } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async recordDelivery(id: string, dto: RecordOrderDeliveryDto) {
    const order = await this.prisma.tradeOrder.findUnique({ where: { id } });
    if (!order) throw new NotFoundException(`Trade order ${id} not found`);

    const nextFulfilled = order.fulfilledKg + dto.kg;
    const deliveries = Array.isArray(order.deliveries)
      ? (order.deliveries as Array<Record<string, unknown>>)
      : [];
    const nextDeliveries = [
      ...deliveries,
      { date: new Date().toISOString(), kg: dto.kg, ref: dto.ref },
    ];
    const nextStatus =
      dto.status ??
      (nextFulfilled >= order.qtyKg
        ? TradeOrderStatus.DELIVERED
        : TradeOrderStatus.PARTIALLY_FULFILLED);

    return this.prisma.tradeOrder.update({
      where: { id },
      data: {
        fulfilledKg: nextFulfilled,
        status: nextStatus,
        deliveries: nextDeliveries as Prisma.InputJsonValue,
      },
    });
  }

  /* -------------------------------------------------- Payment Obligations */

  async createPayment(dto: CreatePaymentObligationDto) {
    const order = await this.prisma.tradeOrder.findUnique({
      where: { id: dto.orderId },
    });
    if (!order) throw new NotFoundException(`Trade order ${dto.orderId} not found`);

    const count = await this.prisma.paymentObligation.count();
    const year = new Date().getFullYear();
    const code = `PAY-${year}-${String(count + 1).padStart(3, '0')}`;

    return this.prisma.paymentObligation.create({
      data: {
        code,
        orderId: dto.orderId,
        milestone: dto.milestone,
        payer: dto.payer,
        payee: dto.payee,
        amountUsd: dto.amountUsd,
        dueAt: new Date(dto.dueAt),
      },
      include: { order: { select: { id: true, code: true } } },
    });
  }

  findAllPayments(state?: PaymentObligationState) {
    return this.prisma.paymentObligation.findMany({
      where: { state },
      include: { order: { select: { id: true, code: true } } },
      orderBy: { dueAt: 'asc' },
    });
  }

  async recordPayment(id: string, dto: RecordPaymentDto) {
    const payment = await this.prisma.paymentObligation.findUnique({
      where: { id },
    });
    if (!payment) {
      throw new NotFoundException(`Payment obligation ${id} not found`);
    }

    const totalPaid = payment.paidUsd + dto.paidUsd;
    const nextState =
      dto.state ??
      (totalPaid >= payment.amountUsd
        ? PaymentObligationState.RECONCILED
        : PaymentObligationState.PARTIALLY_PAID);

    return this.prisma.paymentObligation.update({
      where: { id },
      data: {
        paidUsd: totalPaid,
        method: dto.method,
        reference: dto.reference,
        state: nextState,
      },
    });
  }
}
