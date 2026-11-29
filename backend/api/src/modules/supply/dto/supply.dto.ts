import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  BatchStatus,
  DeclStatus,
  RefineStage,
  ScheduleStatus,
  ShipmentStatus,
  StockStatus,
} from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
} from 'class-validator';

/* --------------------------------------------------------------- Shipments */

export class CreateShipmentDto {
  @ApiProperty({ example: 'LOT-00117' })
  @IsString()
  lotCode: string;

  @ApiProperty({ example: 'Gold' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 'Kigali Site' })
  @IsString()
  origin: string;

  @ApiProperty({ example: 'Kigali Warehouse' })
  @IsString()
  destination: string;

  @ApiProperty({ example: 620 })
  @IsNumber()
  @IsPositive()
  qtyKg: number;

  @ApiProperty({ example: 'Kigali Mineral Haulage' })
  @IsString()
  carrier: string;

  @ApiProperty({ example: 'RAD 412 K' })
  @IsString()
  vehicle: string;

  @ApiProperty({ example: 'Emmanuel Habyarimana' })
  @IsString()
  driver: string;

  @ApiProperty({ example: 'SEAL-70412' })
  @IsString()
  sealId: string;

  @ApiProperty({ example: '2026-12-05T00:00:00.000Z' })
  @IsDateString()
  eta: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateShipmentStatusDto {
  @ApiProperty({ enum: ShipmentStatus, example: ShipmentStatus.DELIVERED })
  @IsEnum(ShipmentStatus)
  status: ShipmentStatus;

  @ApiPropertyOptional({
    example: 620,
    description: 'Measured weight on arrival; auto-flags DISCREPANCY if mismatch > 1%',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  receivedKg?: number;

  @ApiPropertyOptional({ example: 'Arrived intact at Kigali Warehouse' })
  @IsOptional()
  @IsString()
  note?: string;
}

/* ----------------------------------------------------- Warehouse Inventory */

export class CreateStockLotDto {
  @ApiProperty({ example: 'LOT-00120' })
  @IsString()
  lotCode: string;

  @ApiProperty({ example: 'Cassiterite' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 1800 })
  @IsNumber()
  @IsPositive()
  qtyKg: number;

  @ApiProperty({ example: 'Main Warehouse' })
  @IsString()
  location: string;

  @ApiProperty({ example: 'Gatumba Mine' })
  @IsString()
  origin: string;

  @ApiPropertyOptional({ enum: StockStatus, default: StockStatus.AVAILABLE })
  @IsOptional()
  @IsEnum(StockStatus)
  status?: StockStatus;
}

export class UpdateStockLotDto {
  @ApiPropertyOptional({ example: 'Kigali Bonded Store' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ enum: StockStatus })
  @IsOptional()
  @IsEnum(StockStatus)
  status?: StockStatus;

  @ApiPropertyOptional({ example: 1750 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  qtyKg?: number;
}

/* -------------------------------------------------------------- Processing */

export class CreateProcessingBatchDto {
  @ApiProperty({ example: 'LOT-00120' })
  @IsString()
  lotCode: string;

  @ApiProperty({ example: 'Cassiterite' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 1.8, description: 'Input weight in metric tonnes' })
  @IsNumber()
  @IsPositive()
  inputT: number;
}

export class UpdateProcessingBatchDto {
  @ApiPropertyOptional({ enum: BatchStatus })
  @IsOptional()
  @IsEnum(BatchStatus)
  status?: BatchStatus;

  @ApiPropertyOptional({ example: 80 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;

  @ApiPropertyOptional({
    example: 1.72,
    description: 'Output weight in metric tonnes (must not exceed inputT)',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  outputT?: number;
}

/* ---------------------------------------------------------------- Refinery */

export class CreateRefineryBatchDto {
  @ApiProperty({ example: 'LOT-00120' })
  @IsString()
  lotCode: string;

  @ApiPropertyOptional({ description: 'Optional linked ProcessingBatch ID' })
  @IsOptional()
  @IsString()
  processingBatchId?: string;

  @ApiProperty({ example: 'Cassiterite' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 1.72 })
  @IsNumber()
  @IsPositive()
  qtyT: number;
}

export class UpdateRefineryBatchDto {
  @ApiPropertyOptional({ enum: RefineStage })
  @IsOptional()
  @IsEnum(RefineStage)
  stage?: RefineStage;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progress?: number;

  @ApiPropertyOptional({ example: 99.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  purityPct?: number;
}

/* ------------------------------------------------------ Export Declaration */

export class CreateExportDeclDto {
  @ApiProperty({ example: 'LOT-00117' })
  @IsString()
  lotCode: string;

  @ApiProperty({ example: 'Wolframite' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 900 })
  @IsNumber()
  @IsPositive()
  qtyKg: number;

  @ApiProperty({ example: 'Antwerp, BE' })
  @IsString()
  destination: string;

  @ApiProperty({ example: 'Umicore Trading' })
  @IsString()
  buyer: string;

  @ApiProperty({ example: 19800 })
  @IsNumber()
  @IsPositive()
  valueUsd: number;

  @ApiPropertyOptional({
    example: { 'Commercial invoice': 'invoice.pdf', 'Packing list': 'packing-list.pdf' },
  })
  @IsOptional()
  @IsObject()
  docs?: Record<string, string>;
}

export class UpdateExportDeclDto {
  @ApiPropertyOptional({ enum: DeclStatus })
  @IsOptional()
  @IsEnum(DeclStatus)
  status?: DeclStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  royaltyPaid?: boolean;

  @ApiPropertyOptional({
    description: 'Merged into existing customs docs checklist',
  })
  @IsOptional()
  @IsObject()
  docs?: Record<string, string>;
}

/* ------------------------------------------------------- Report Schedules */

export class CreateScheduleDto {
  @ApiProperty({ example: 'Compliance Report' })
  @IsString()
  report: string;

  @ApiProperty({ enum: ['Weekly', 'Monthly', 'Quarterly'], example: 'Monthly' })
  @IsIn(['Weekly', 'Monthly', 'Quarterly'])
  frequency: 'Weekly' | 'Monthly' | 'Quarterly';

  @ApiProperty({ example: '2026-12-31T00:00:00.000Z' })
  @IsDateString()
  nextRunAt: string;
}

export class UpdateScheduleStatusDto {
  @ApiProperty({ enum: ScheduleStatus, example: ScheduleStatus.PAUSED })
  @IsEnum(ScheduleStatus)
  status: ScheduleStatus;
}
