import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BatchStatus,
  DeclStatus,
  Prisma,
  RefineStage,
  ScheduleStatus,
  ShipmentStatus,
  StockStatus,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateExportDeclDto,
  CreateProcessingBatchDto,
  CreateRefineryBatchDto,
  CreateScheduleDto,
  CreateShipmentDto,
  CreateStockLotDto,
  UpdateExportDeclDto,
  UpdateProcessingBatchDto,
  UpdateRefineryBatchDto,
  UpdateShipmentStatusDto,
  UpdateStockLotDto,
} from './dto/supply.dto.js';

const WAREHOUSE_CAPACITY: Record<string, number> = {
  'Main Warehouse': 2500,
  'Regional Depot': 2000,
  'Remote Storage': 800,
  'Kigali Bonded Store': 1500,
  'Rubavu Depot': 1000,
  'Kigali Warehouse': 2000,
};

const ROYALTY_RATE: Record<string, number> = {
  Gold: 0.06,
  Coltan: 0.04,
  Tantalum: 0.04,
  Tin: 0.04,
  Cassiterite: 0.04,
  Wolframite: 0.04,
};

const REQUIRED_EXPORT_DOCS = [
  'Commercial invoice',
  'Packing list',
  'Certificate of origin',
  'ICGLR regional certificate',
  'Assay certificate',
  'RMB export permit',
];

@Injectable()
export class SupplyService {
  constructor(private readonly prisma: PrismaService) {}

  /* ------------------------------------------------------------- Shipments */

  async createShipment(dto: CreateShipmentDto) {
    const count = await this.prisma.shipment.count();
    const year = new Date().getFullYear();
    const code = `SHP-${year}-${String(count + 1).padStart(5, '0')}`;

    return this.prisma.shipment.create({
      data: {
        code,
        lotCode: dto.lotCode,
        mineralType: dto.mineralType,
        origin: dto.origin,
        destination: dto.destination,
        qtyKg: dto.qtyKg,
        carrier: dto.carrier,
        vehicle: dto.vehicle,
        driver: dto.driver,
        sealId: dto.sealId,
        eta: new Date(dto.eta),
        note: dto.note,
        status: ShipmentStatus.PENDING,
        history: {
          create: { status: ShipmentStatus.PENDING, note: dto.note },
        },
      },
      include: { history: { orderBy: { occurredAt: 'asc' } } },
    });
  }

  findAllShipments(filters?: { status?: ShipmentStatus; lotCode?: string }) {
    return this.prisma.shipment.findMany({
      where: { status: filters?.status, lotCode: filters?.lotCode },
      include: { history: { orderBy: { occurredAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneShipment(id: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id },
      include: { history: { orderBy: { occurredAt: 'asc' } } },
    });
    if (!shipment) throw new NotFoundException(`Shipment ${id} not found`);
    return shipment;
  }

  async updateShipmentStatus(id: string, dto: UpdateShipmentStatusDto) {
    const existing = await this.findOneShipment(id);
    let nextStatus = dto.status;
    let note = dto.note;

    // Auto-flag mass-balance discrepancy if received weight differs by > 1%
    if (dto.receivedKg !== undefined && existing.qtyKg > 0) {
      const diffRatio = Math.abs(dto.receivedKg - existing.qtyKg) / existing.qtyKg;
      if (diffRatio > 0.01 && nextStatus === ShipmentStatus.DELIVERED) {
        nextStatus = ShipmentStatus.DISCREPANCY;
        note =
          note ??
          `Weight mismatch at receiving (${dto.receivedKg} kg received vs ${existing.qtyKg} kg dispatched)`;
      }
    }

    return this.prisma.shipment.update({
      where: { id },
      data: {
        status: nextStatus,
        receivedKg: dto.receivedKg ?? existing.receivedKg,
        note: note ?? existing.note,
        departedAt:
          nextStatus === ShipmentStatus.DISPATCHED && !existing.departedAt
            ? new Date()
            : existing.departedAt,
        history: {
          create: { status: nextStatus, note },
        },
      },
      include: { history: { orderBy: { occurredAt: 'asc' } } },
    });
  }

  /* --------------------------------------------------- Warehouse Inventory */

  async createStockLot(dto: CreateStockLotDto) {
    try {
      return await this.prisma.stockLot.create({
        data: {
          lotCode: dto.lotCode,
          mineralType: dto.mineralType,
          qtyKg: dto.qtyKg,
          location: dto.location,
          origin: dto.origin,
          status: dto.status ?? StockStatus.AVAILABLE,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`Stock lot ${dto.lotCode} already exists`);
      }
      throw error;
    }
  }

  async findAllStock(filters?: { location?: string; status?: StockStatus }) {
    const items = await this.prisma.stockLot.findMany({
      where: { location: filters?.location, status: filters?.status },
      orderBy: { updatedAt: 'desc' },
    });

    const usageByWarehouse: Record<string, { usedKg: number; capacityKg: number }> =
      {};
    for (const [name, cap] of Object.entries(WAREHOUSE_CAPACITY)) {
      usageByWarehouse[name] = { usedKg: 0, capacityKg: cap };
    }
    for (const item of items) {
      if (!usageByWarehouse[item.location]) {
        usageByWarehouse[item.location] = { usedKg: 0, capacityKg: 2000 };
      }
      usageByWarehouse[item.location].usedKg += item.qtyKg;
    }

    return { items, warehouses: usageByWarehouse };
  }

  async updateStockLot(id: string, dto: UpdateStockLotDto) {
    const existing = await this.prisma.stockLot.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Stock lot ${id} not found`);
    return this.prisma.stockLot.update({ where: { id }, data: dto });
  }

  /* ------------------------------------------------------------ Processing */

  async createProcessingBatch(dto: CreateProcessingBatchDto) {
    const count = await this.prisma.processingBatch.count();
    const year = new Date().getFullYear();
    const code = `BATCH-${year}-${String(count + 1).padStart(5, '0')}`;
    return this.prisma.processingBatch.create({
      data: {
        code,
        lotCode: dto.lotCode,
        mineralType: dto.mineralType,
        inputT: dto.inputT,
      },
    });
  }

  findAllProcessingBatches(status?: BatchStatus) {
    return this.prisma.processingBatch.findMany({
      where: { status },
      include: { _count: { select: { refineryBatches: true } } },
      orderBy: { startedAt: 'desc' },
    });
  }

  async updateProcessingBatch(id: string, dto: UpdateProcessingBatchDto) {
    const batch = await this.prisma.processingBatch.findUnique({
      where: { id },
    });
    if (!batch) {
      throw new NotFoundException(`Processing batch ${id} not found`);
    }
    if (dto.outputT !== undefined && dto.outputT > batch.inputT) {
      throw new BadRequestException(
        `Mass-balance violation: output (${dto.outputT} t) cannot exceed input (${batch.inputT} t)`,
      );
    }

    return this.prisma.processingBatch.update({
      where: { id },
      data: {
        status: dto.status,
        progress: dto.progress,
        outputT: dto.outputT,
        completedAt:
          dto.status === BatchStatus.COMPLETED ? new Date() : undefined,
      },
    });
  }

  /* -------------------------------------------------------------- Refinery */

  async createRefineryBatch(dto: CreateRefineryBatchDto) {
    const count = await this.prisma.refineryBatch.count();
    const year = new Date().getFullYear();
    const code = `REF-${year}-${String(count + 1).padStart(5, '0')}`;
    return this.prisma.refineryBatch.create({
      data: {
        code,
        lotCode: dto.lotCode,
        processingBatchId: dto.processingBatchId,
        mineralType: dto.mineralType,
        qtyT: dto.qtyT,
      },
    });
  }

  findAllRefineryBatches(stage?: RefineStage) {
    return this.prisma.refineryBatch.findMany({
      where: { stage },
      include: {
        processingBatch: { select: { id: true, code: true, status: true } },
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  async updateRefineryBatch(id: string, dto: UpdateRefineryBatchDto) {
    const batch = await this.prisma.refineryBatch.findUnique({ where: { id } });
    if (!batch) throw new NotFoundException(`Refinery batch ${id} not found`);
    return this.prisma.refineryBatch.update({
      where: { id },
      data: dto,
    });
  }

  /* ---------------------------------------------------- Export Declarations */

  async createExportDeclaration(dto: CreateExportDeclDto) {
    const count = await this.prisma.exportDeclaration.count();
    const year = new Date().getFullYear();
    const code = `EXP-${year}-${String(count + 1).padStart(5, '0')}`;
    const rate = ROYALTY_RATE[dto.mineralType] ?? 0.04;
    const royaltyUsd = Math.round(dto.valueUsd * rate * 100) / 100;

    return this.prisma.exportDeclaration.create({
      data: {
        code,
        lotCode: dto.lotCode,
        mineralType: dto.mineralType,
        qtyKg: dto.qtyKg,
        destination: dto.destination,
        buyer: dto.buyer,
        valueUsd: dto.valueUsd,
        royaltyUsd,
        docs: dto.docs ?? {},
      },
    });
  }

  findAllExportDeclarations(status?: DeclStatus) {
    return this.prisma.exportDeclaration.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneExportDeclaration(id: string) {
    const decl = await this.prisma.exportDeclaration.findUnique({
      where: { id },
    });
    if (!decl) {
      throw new NotFoundException(`Export declaration ${id} not found`);
    }
    const docsObj = (decl.docs as Record<string, string>) ?? {};
    const missingDocs = REQUIRED_EXPORT_DOCS.filter((d) => !docsObj[d]);
    return { ...decl, missingDocs, docsComplete: missingDocs.length === 0 };
  }

  async updateExportDeclaration(id: string, dto: UpdateExportDeclDto) {
    const existing = await this.findOneExportDeclaration(id);
    const mergedDocs = {
      ...((existing.docs as Record<string, string>) ?? {}),
      ...(dto.docs ?? {}),
    };

    if (dto.status === DeclStatus.SUBMITTED) {
      const missing = REQUIRED_EXPORT_DOCS.filter((d) => !mergedDocs[d]);
      if (missing.length > 0) {
        throw new BadRequestException(
          `Cannot submit declaration ${existing.code}; missing required documents: ${missing.join(', ')}`,
        );
      }
    }

    if (
      (dto.status === DeclStatus.CLEARED || dto.status === DeclStatus.EXPORTED) &&
      !(dto.royaltyPaid ?? existing.royaltyPaid)
    ) {
      throw new BadRequestException(
        `RMB royalty must be paid before clearing or exporting ${existing.code}`,
      );
    }

    return this.prisma.exportDeclaration.update({
      where: { id },
      data: {
        status: dto.status,
        royaltyPaid: dto.royaltyPaid,
        docs: mergedDocs,
        submittedAt:
          dto.status === DeclStatus.SUBMITTED && !existing.submittedAt
            ? new Date()
            : existing.submittedAt,
      },
    });
  }

  /* ----------------------------------------------------- Report Schedules */

  async createSchedule(dto: CreateScheduleDto) {
    const count = await this.prisma.reportSchedule.count();
    const code = `SCH-${String(count + 1).padStart(3, '0')}`;
    return this.prisma.reportSchedule.create({
      data: {
        code,
        report: dto.report,
        frequency: dto.frequency,
        nextRunAt: new Date(dto.nextRunAt),
      },
    });
  }

  findAllSchedules() {
    return this.prisma.reportSchedule.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateScheduleStatus(id: string, status: ScheduleStatus) {
    const sch = await this.prisma.reportSchedule.findUnique({ where: { id } });
    if (!sch) throw new NotFoundException(`Report schedule ${id} not found`);
    return this.prisma.reportSchedule.update({
      where: { id },
      data: { status },
    });
  }

  /* ----------------------------------------------------- Activity Feed */

  async getActivityFeed() {
    const [shipments, batches, refineries, exports] = await Promise.all([
      this.prisma.shipment.findMany({ orderBy: { updatedAt: 'desc' }, take: 10 }),
      this.prisma.processingBatch.findMany({ orderBy: { updatedAt: 'desc' }, take: 10 }),
      this.prisma.refineryBatch.findMany({ orderBy: { updatedAt: 'desc' }, take: 10 }),
      this.prisma.exportDeclaration.findMany({ orderBy: { updatedAt: 'desc' }, take: 10 }),
    ]);

    const feed = [
      ...shipments.map((s) => ({
        id: `SHP-${s.id}`,
        area: 'shipment' as const,
        text: `Shipment ${s.code} (${s.mineralType}) is ${s.status.toLowerCase().replace('_', ' ')} (${s.origin} -> ${s.destination})`,
        date: s.updatedAt.toISOString(),
      })),
      ...batches.map((b) => ({
        id: `PRC-${b.id}`,
        area: 'processing' as const,
        text: `Batch ${b.code} (${b.mineralType}, ${b.inputT} t) is ${b.status.toLowerCase().replace('_', ' ')} (${b.progress}%)`,
        date: b.updatedAt.toISOString(),
      })),
      ...refineries.map((r) => ({
        id: `REF-${r.id}`,
        area: 'refinery' as const,
        text: `Refinery batch ${r.code} (${r.mineralType}) in stage ${r.stage.toLowerCase().replace('_', ' ')}`,
        date: r.updatedAt.toISOString(),
      })),
      ...exports.map((e) => ({
        id: `EXP-${e.id}`,
        area: 'export' as const,
        text: `Export declaration ${e.code} to ${e.destination} is ${e.status.toLowerCase().replace('_', ' ')}`,
        date: e.updatedAt.toISOString(),
      })),
    ];

    return feed.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }
}
