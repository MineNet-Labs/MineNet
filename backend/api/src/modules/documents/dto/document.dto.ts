import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StorageVisibility } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class UploadDocumentDto {
  @ApiProperty({
    example: 'Certificate',
    description:
      'Document category (Licence, Certificate, AssayReport, Permit, Photo, Policy, Claim)',
  })
  @IsString()
  @MinLength(2)
  docType: string;

  @ApiProperty({ example: 'Jean Uwimana' })
  @IsString()
  @MinLength(2)
  uploadedBy: string;

  @ApiPropertyOptional({ description: 'Optional Organization ID' })
  @IsOptional()
  @IsString()
  organizationId?: string;

  @ApiPropertyOptional({
    description:
      'Optional MineralLot ID: creates a LOT_DOCUMENT evidence bundle and a DOCUMENT_ADDED passport event whose dataHash is the bundle anchor',
  })
  @IsOptional()
  @IsString()
  lotId?: string;

  @ApiPropertyOptional({
    enum: StorageVisibility,
    default: StorageVisibility.PRIVATE,
    description:
      'PRIVATE (default): encrypted before pinning to IPFS. PUBLIC: pinned as-is, readable by anyone with the CID',
  })
  @IsOptional()
  @IsEnum(StorageVisibility)
  visibility?: StorageVisibility;
}

export class VerifyDocumentHashDto {
  @ApiPropertyOptional({
    description: 'SHA-256 hex hash to compare (with or without 0x prefix)',
  })
  @IsOptional()
  @IsString()
  sha256Hash?: string;

  @ApiPropertyOptional({
    description: 'keccak256 hex hash to compare (with 0x prefix)',
  })
  @IsOptional()
  @IsString()
  keccak256Hash?: string;

  @ApiPropertyOptional({ description: 'IPFS CID to compare' })
  @IsOptional()
  @IsString()
  cid?: string;
}

export class CreateEvidenceDto {
  @ApiProperty({
    example: 'LOT_REGISTRATION',
    description:
      'What the bundle proves, e.g. LOT_REGISTRATION, INSPECTION_REPORT, CUSTODY_RECEIPT, LISTING_TERMS, DISPUTE_CLAIM',
  })
  @IsString()
  @Matches(/^[A-Z][A-Z0-9_]{1,63}$/)
  kind: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Document IDs to include',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  documentIds?: string[];

  @ApiPropertyOptional({
    description:
      'Structured data (e.g. listing terms). Encrypted unless visibility is PUBLIC',
    example: { pricePerKgUsd: 52, incoterm: 'FCA Kigali' },
  })
  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;

  @ApiPropertyOptional({
    enum: StorageVisibility,
    default: StorageVisibility.PRIVATE,
  })
  @IsOptional()
  @IsEnum(StorageVisibility)
  visibility?: StorageVisibility;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lotId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  organizationId?: string;

  @ApiPropertyOptional({ example: 'Jean Uwimana' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class ConfirmAnchorDto {
  @ApiProperty({
    example: '0x' + 'ab'.repeat(32),
    description: 'Hash of the transaction the wallet sent',
  })
  @Matches(/^0x[0-9a-fA-F]{64}$/)
  txHash: string;
}
