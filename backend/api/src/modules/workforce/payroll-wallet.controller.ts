import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PayrollWalletService } from './payroll-wallet.service.js';

export class UpdatePayrollWalletDto {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  autoPay?: boolean;

  @ApiPropertyOptional({ example: 28 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(28)
  payDay?: number;
}

export class FundPayrollWalletDto {
  @ApiProperty({ example: 650000 })
  @IsNumber()
  @IsPositive()
  amountRwf: number;

  @ApiProperty({ enum: ['Wallet', 'Mobile banking'], example: 'Wallet' })
  @IsIn(['Wallet', 'Mobile banking'])
  source: 'Wallet' | 'Mobile banking';

  @ApiPropertyOptional({ example: '0x9b1e...44c2' })
  @IsOptional()
  @IsString()
  txHash?: string;
}

@ApiTags('payroll-wallet')
@Controller('workforce/payroll-wallet')
export class PayrollWalletController {
  constructor(private readonly walletService: PayrollWalletService) {}

  @Get(':organizationId')
  @ApiOperation({
    summary: 'Get or initialize an organization payroll wallet & funding history',
  })
  getWallet(@Param('organizationId') organizationId: string) {
    return this.walletService.getOrCreate(organizationId);
  }

  @Patch(':organizationId')
  @ApiOperation({ summary: 'Update payroll wallet auto-pay and payDay settings' })
  updateSettings(
    @Param('organizationId') organizationId: string,
    @Body() dto: UpdatePayrollWalletDto,
  ) {
    return this.walletService.updateSettings(organizationId, dto);
  }

  @Post(':organizationId/fund')
  @ApiOperation({ summary: 'Record a funding deposit into the payroll wallet' })
  fund(
    @Param('organizationId') organizationId: string,
    @Body() dto: FundPayrollWalletDto,
  ) {
    return this.walletService.fund(organizationId, dto);
  }
}
