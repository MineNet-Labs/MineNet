import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  BatchStatus,
  DeclStatus,
  RefineStage,
  ShipmentStatus,
  StockStatus,
} from '@prisma/client';
import {
  paginateArray,
  parsePagination,
} from '../../common/pagination.js';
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
  UpdateScheduleStatusDto,
  UpdateShipmentStatusDto,
  UpdateStockLotDto,
} from './dto/supply.dto.js';
import { SupplyService } from './supply.service.js';

@ApiTags('supply-chain')
@Controller('supply')
export class SupplyController {
  constructor(private readonly supplyService: SupplyService) {}

  /* ------------------------------------------------------------- Shipments */

  @Post('shipments')
  @ApiOperation({ summary: 'Create a supply chain shipment' })
  createShipment(@Body() dto: CreateShipmentDto) {
    return this.supplyService.createShipment(dto);
  }

  @Get('shipments')
  @ApiOperation({ summary: 'List shipments with status history (optional ?page=&limit=&search=)' })
  @ApiQuery({ name: 'status', enum: ShipmentStatus, required: false })
  @ApiQuery({ name: 'lotCode', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllShipments(
    @Query('status') status?: ShipmentStatus,
    @Query('lotCode') lotCode?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    let rows = await this.supplyService.findAllShipments({ status, lotCode });
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.lotCode.toLowerCase().includes(q) ||
          s.destination.toLowerCase().includes(q),
      );
    }
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Get('shipments/:id')
  @ApiOperation({ summary: 'Get shipment details & history' })
  findOneShipment(@Param('id') id: string) {
    return this.supplyService.findOneShipment(id);
  }

  @Patch('shipments/:id/status')
  @ApiOperation({
    summary:
      'Advance shipment status (auto-flags DISCREPANCY if receivedKg differs > 1%)',
  })
  updateShipmentStatus(
    @Param('id') id: string,
    @Body() dto: UpdateShipmentStatusDto,
  ) {
    return this.supplyService.updateShipmentStatus(id, dto);
  }

  /* --------------------------------------------------- Warehouse Inventory */

  @Post('inventory')
  @ApiOperation({ summary: 'Record a stock lot in warehouse inventory' })
  createStockLot(@Body() dto: CreateStockLotDto) {
    return this.supplyService.createStockLot(dto);
  }

  @Get('inventory')
  @ApiOperation({
    summary: 'List warehouse inventory with per-warehouse capacity utilization',
  })
  @ApiQuery({ name: 'location', required: false })
  @ApiQuery({ name: 'status', enum: StockStatus, required: false })
  findAllStock(
    @Query('location') location?: string,
    @Query('status') status?: StockStatus,
  ) {
    return this.supplyService.findAllStock({ location, status });
  }

  @Patch('inventory/:id')
  @ApiOperation({ summary: 'Update stock lot location, weight, or status' })
  updateStockLot(@Param('id') id: string, @Body() dto: UpdateStockLotDto) {
    return this.supplyService.updateStockLot(id, dto);
  }

  /* ------------------------------------------------------------ Processing */

  @Post('processing')
  @ApiOperation({ summary: 'Start a primary processing batch' })
  createProcessingBatch(@Body() dto: CreateProcessingBatchDto) {
    return this.supplyService.createProcessingBatch(dto);
  }

  @Get('processing')
  @ApiOperation({ summary: 'List processing batches (optional ?page=&limit=)' })
  @ApiQuery({ name: 'status', enum: BatchStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllProcessingBatches(
    @Query('status') status?: BatchStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.supplyService.findAllProcessingBatches(status);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('processing/:id')
  @ApiOperation({
    summary:
      'Update processing batch progress/output (enforces mass-balance outputT <= inputT)',
  })
  updateProcessingBatch(
    @Param('id') id: string,
    @Body() dto: UpdateProcessingBatchDto,
  ) {
    return this.supplyService.updateProcessingBatch(id, dto);
  }

  /* -------------------------------------------------------------- Refinery */

  @Post('refinery')
  @ApiOperation({ summary: 'Start a refinery batch' })
  createRefineryBatch(@Body() dto: CreateRefineryBatchDto) {
    return this.supplyService.createRefineryBatch(dto);
  }

  @Get('refinery')
  @ApiOperation({ summary: 'List refinery batches (optional ?page=&limit=)' })
  @ApiQuery({ name: 'stage', enum: RefineStage, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllRefineryBatches(
    @Query('stage') stage?: RefineStage,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.supplyService.findAllRefineryBatches(stage);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('refinery/:id')
  @ApiOperation({ summary: 'Update refinery stage, progress, or final purity' })
  updateRefineryBatch(
    @Param('id') id: string,
    @Body() dto: UpdateRefineryBatchDto,
  ) {
    return this.supplyService.updateRefineryBatch(id, dto);
  }

  /* ---------------------------------------------------- Export Declarations */

  @Post('exports')
  @ApiOperation({
    summary:
      'Create a customs export declaration (auto-calculates RMB royalty)',
  })
  createExportDeclaration(@Body() dto: CreateExportDeclDto) {
    return this.supplyService.createExportDeclaration(dto);
  }

  @Get('exports')
  @ApiOperation({ summary: 'List export declarations (optional ?page=&limit=)' })
  @ApiQuery({ name: 'status', enum: DeclStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllExportDeclarations(
    @Query('status') status?: DeclStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.supplyService.findAllExportDeclarations(status);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Get('exports/:id')
  @ApiOperation({
    summary: 'Get export declaration with missing customs document checklist',
  })
  findOneExportDeclaration(@Param('id') id: string) {
    return this.supplyService.findOneExportDeclaration(id);
  }

  @Patch('exports/:id')
  @ApiOperation({
    summary:
      'Update export declaration docs, royaltyPaid, or status (enforces docs & royalty rules)',
  })
  updateExportDeclaration(
    @Param('id') id: string,
    @Body() dto: UpdateExportDeclDto,
  ) {
    return this.supplyService.updateExportDeclaration(id, dto);
  }

  /* ----------------------------------------------------- Report Schedules */

  @Post('schedules')
  @ApiOperation({ summary: 'Create a recurring supply chain report schedule' })
  createSchedule(@Body() dto: CreateScheduleDto) {
    return this.supplyService.createSchedule(dto);
  }

  @Get('schedules')
  @ApiOperation({ summary: 'List scheduled supply chain reports' })
  findAllSchedules() {
    return this.supplyService.findAllSchedules();
  }

  @Patch('schedules/:id/status')
  @ApiOperation({ summary: 'Pause or activate a report schedule' })
  updateScheduleStatus(
    @Param('id') id: string,
    @Body() dto: UpdateScheduleStatusDto,
  ) {
    return this.supplyService.updateScheduleStatus(id, dto.status);
  }

  /* ----------------------------------------------------- Activity Feed */

  @Get('activity')
  @ApiOperation({
    summary:
      'Get recent Supply Chain activity feed (optional ?area=&page=&limit=)',
  })
  @ApiQuery({ name: 'area', required: false, example: 'shipment' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async getActivityFeed(
    @Query('area') area?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    let rows = await this.supplyService.getActivityFeed();
    if (area) {
      rows = rows.filter((a) => a.area === area);
    }
    return paginateArray(rows, parsePagination(page, limit));
  }
}
