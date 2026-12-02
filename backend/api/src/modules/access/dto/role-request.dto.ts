import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApprovalStatus } from '@prisma/client';
import {
  IsArray,
  IsEmail,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateRoleRequestDto {
  @ApiProperty({ example: '0x7a3f9c21d4b8e6a05c1f2b9e8d7c6a5b4e3f2a10' })
  @IsString()
  walletAddress: string;

  @ApiProperty({
    example: 'Miner',
    description: 'Portal role requested (Buyer, Miner, Trader, Transporter, Warehouse, Processor, Refinery, Exporter, Insurer, Compliance)',
  })
  @IsString()
  role: string;

  @ApiProperty({ example: 'Uwimana Mining Cooperative' })
  @IsString()
  @MinLength(2)
  orgName: string;

  @ApiProperty({ example: 'jean@uwimana-coop.rw' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: ['Mining licence', 'RDB registration'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  docs?: string[];

  @ApiPropertyOptional({
    description: 'Full registration form details (orgType, regNo, country, city, phone, licenceNo, etc.)',
  })
  @IsOptional()
  @IsObject()
  details?: Record<string, unknown>;
}

export class DecideRoleRequestDto {
  @ApiProperty({ enum: [ApprovalStatus.APPROVED, ApprovalStatus.REJECTED] })
  @IsIn([ApprovalStatus.APPROVED, ApprovalStatus.REJECTED])
  status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ example: 'RMB Officer M. Habineza' })
  @IsOptional()
  @IsString()
  decidedBy?: string;
}
