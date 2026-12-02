import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PaymentObligationState,
  TradeOrderStatus,
} from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreateTradeContractDto {
  @ApiProperty({ example: 'Spot purchase' })
  @IsString()
  contractType: string;

  @ApiProperty({ example: 'Goldline Trading' })
  @IsString()
  counterparty: string;

  @ApiProperty({ example: 'Gold' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 120 })
  @IsNumber()
  @IsPositive()
  qtyKg: number;

  @ApiProperty({ example: 36000 })
  @IsNumber()
  @IsPositive()
  totalUsd: number;

  @ApiProperty({ example: '2026-12-30T00:00:00.000Z' })
  @IsDateString()
  termEnds: string;

  @ApiProperty({ example: '30% deposit · 70% on delivery' })
  @IsString()
  paymentTerms: string;

  @ApiProperty({ example: 'DAP Kigali' })
  @IsString()
  incoterm: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  offerId?: string;
}

export class SignTradeContractDto {
  @ApiProperty({ enum: ['seller', 'buyer'], example: 'seller' })
  @IsIn(['seller', 'buyer'])
  party: 'seller' | 'buyer';

  @ApiProperty({ example: 'Kamonyi Minerals' })
  @IsString()
  signedBy: string;
}

export class RaiseContractDisputeDto {
  @ApiProperty({ example: 'Buyer reports 4 kg short on delivery DN-0882' })
  @IsString()
  reason: string;

  @ApiProperty({ example: 'Kivu Metals' })
  @IsString()
  raisedBy: string;
}

export class CreateTradeOrderDto {
  @ApiProperty({ description: 'Active TradeContract ID' })
  @IsString()
  contractId: string;

  @ApiProperty({ example: 'Kivu Metals' })
  @IsString()
  buyer: string;

  @ApiProperty({ example: 'Coltan' })
  @IsString()
  mineralType: string;

  @ApiProperty({ example: 800 })
  @IsNumber()
  @IsPositive()
  qtyKg: number;

  @ApiProperty({ example: 52000 })
  @IsNumber()
  @IsPositive()
  totalUsd: number;

  @ApiProperty({ example: '2026-12-15T00:00:00.000Z' })
  @IsDateString()
  dueAt: string;
}

export class RecordOrderDeliveryDto {
  @ApiProperty({ example: 300 })
  @IsNumber()
  @IsPositive()
  kg: number;

  @ApiProperty({ example: 'DN-0901' })
  @IsString()
  ref: string;

  @ApiPropertyOptional({ enum: TradeOrderStatus })
  @IsOptional()
  @IsEnum(TradeOrderStatus)
  status?: TradeOrderStatus;
}

export class CreatePaymentObligationDto {
  @ApiProperty({ description: 'TradeOrder ID' })
  @IsString()
  orderId: string;

  @ApiProperty({ enum: ['Deposit', 'Delivery', 'Final'], example: 'Deposit' })
  @IsIn(['Deposit', 'Delivery', 'Final'])
  milestone: 'Deposit' | 'Delivery' | 'Final';

  @ApiProperty({ example: 'Kivu Metals' })
  @IsString()
  payer: string;

  @ApiProperty({ example: 'Kamonyi Minerals' })
  @IsString()
  payee: string;

  @ApiProperty({ example: 15600 })
  @IsNumber()
  @IsPositive()
  amountUsd: number;

  @ApiProperty({ example: '2026-12-10T00:00:00.000Z' })
  @IsDateString()
  dueAt: string;
}

export class RecordPaymentDto {
  @ApiProperty({ example: 15600 })
  @IsNumber()
  @IsPositive()
  paidUsd: number;

  @ApiProperty({ example: 'Bank transfer' })
  @IsString()
  method: string;

  @ApiProperty({ example: 'BK-TRX-55120' })
  @IsString()
  reference: string;

  @ApiPropertyOptional({ enum: PaymentObligationState })
  @IsOptional()
  @IsEnum(PaymentObligationState)
  state?: PaymentObligationState;
}
