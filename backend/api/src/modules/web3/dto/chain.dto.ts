import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, Matches } from 'class-validator';

export class PrepareTxDto {
  @ApiProperty({ example: 'LotPassport' })
  @IsString()
  contract: string;

  @ApiProperty({ example: 'anchorDocument' })
  @IsString()
  functionName: string;

  @ApiProperty({
    example: ['12', '0x' + '00'.repeat(32)],
    description:
      'Arguments in ABI order. Integers as strings, structs as objects. bytes32 shorthands: id:GOLD, role:MINER, str:RWF, ref:LOT-00101',
    type: [Object],
  })
  @IsArray()
  args: unknown[];

  @ApiPropertyOptional({
    description: 'Full signature, only for overloaded functions',
  })
  @IsOptional()
  @IsString()
  signature?: string;

  @ApiPropertyOptional({
    description:
      'Wallet that will send it; when set the call is simulated and reverts are decoded',
  })
  @IsOptional()
  @Matches(/^0x[0-9a-fA-F]{40}$/)
  from?: string;
}

export class ReadContractDto {
  @ApiProperty({ example: 'LotPassport' })
  @IsString()
  contract: string;

  @ApiProperty({ example: 'getLot' })
  @IsString()
  functionName: string;

  @ApiPropertyOptional({ example: ['1'], type: [Object] })
  @IsOptional()
  @IsArray()
  args?: unknown[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  signature?: string;
}

export class RecordTxDto {
  @ApiProperty({ example: '0x' + 'ab'.repeat(32) })
  @Matches(/^0x[0-9a-fA-F]{64}$/)
  txHash: string;
}
