import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CaseStatus,
  ComplianceRating,
  FacilityStatus,
  PriorityLevel,
  VerifyStatus,
} from '@prisma/client';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

/* -------------------------------------------------------------- Facilities */

export class CreateFacilityDto {
  @ApiProperty({ example: 'Nyabihu Mining Site' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'Mining Site' })
  @IsString()
  facilityType: string;

  @ApiProperty({ example: 'Nyabihu, RW' })
  @IsString()
  location: string;

  @ApiProperty({ example: -1.65 })
  @IsNumber()
  lat: number;

  @ApiProperty({ example: 29.51 })
  @IsNumber()
  lng: number;

  @ApiProperty({ example: 'Uwimana Mining Cooperative' })
  @IsString()
  operator: string;

  @ApiProperty({ example: 'ML-2025-083' })
  @IsString()
  licence: string;
}

export class UpdateFacilityComplianceDto {
  @ApiPropertyOptional({ enum: FacilityStatus })
  @IsOptional()
  @IsEnum(FacilityStatus)
  status?: FacilityStatus;

  @ApiPropertyOptional({ enum: ComplianceRating })
  @IsOptional()
  @IsEnum(ComplianceRating)
  compliance?: ComplianceRating;
}

/* ------------------------------------------------------- Compliance Audits */

export class CreateAuditDto {
  @ApiProperty({ example: 'Site Audit' })
  @IsString()
  auditType: string;

  @ApiProperty({ description: 'Facility ID' })
  @IsString()
  facilityId: string;

  @ApiProperty({ example: '2026-12-15T09:00:00.000Z' })
  @IsDateString()
  dueAt: string;

  @ApiPropertyOptional({ enum: PriorityLevel, default: PriorityLevel.MEDIUM })
  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;

  @ApiProperty({ example: 'Aline Niyonzima' })
  @IsString()
  auditor: string;
}

export class CompleteAuditDto {
  @ApiProperty({ enum: ['PASS', 'FAIL'], example: 'PASS' })
  @IsIn(['PASS', 'FAIL'])
  result: 'PASS' | 'FAIL';

  @ApiProperty({
    example: 'Registers up to date. Workers PPE compliant and tailings checked.',
  })
  @IsString()
  findings: string;
}

/* -------------------------------------------------- Document Verifications */

export class CreateVerificationDto {
  @ApiProperty({ example: 'Origin Certificate' })
  @IsString()
  verifyType: string;

  @ApiProperty({ example: 'LOT-00117' })
  @IsString()
  ref: string;

  @ApiProperty({ example: 'R. Mugenzi' })
  @IsString()
  submittedBy: string;

  @ApiPropertyOptional({ enum: PriorityLevel, default: PriorityLevel.MEDIUM })
  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;
}

export class DecideVerificationDto {
  @ApiProperty({
    enum: [VerifyStatus.IN_REVIEW, VerifyStatus.APPROVED, VerifyStatus.REJECTED],
    example: VerifyStatus.APPROVED,
  })
  @IsIn([VerifyStatus.IN_REVIEW, VerifyStatus.APPROVED, VerifyStatus.REJECTED])
  status: 'IN_REVIEW' | 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ example: 'All 4 compliance checks verified against register.' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({
    description: 'Updated checklist items [{ label, ok }]',
  })
  @IsOptional()
  @IsArray()
  checks?: Array<{ label: string; ok?: boolean }>;
}

/* -------------------------------------------------------- Compliance Cases */

export class CreateComplianceCaseDto {
  @ApiProperty({ example: 'LOT-00117' })
  @IsString()
  ref: string;

  @ApiProperty({ example: 'Missing receiving weight confirmation' })
  @IsString()
  issue: string;

  @ApiProperty({ example: 'Logistics Officer' })
  @IsString()
  responsible: string;

  @ApiPropertyOptional({ enum: PriorityLevel, default: PriorityLevel.MEDIUM })
  @IsOptional()
  @IsEnum(PriorityLevel)
  severity?: PriorityLevel;

  @ApiProperty({ example: 'Receiving' })
  @IsString()
  stage: string;

  @ApiPropertyOptional({ example: 'Receiving record has no signed weight slip.' })
  @IsOptional()
  @IsString()
  initialNote?: string;
}

export class AddCaseNoteDto {
  @ApiProperty({ example: 'Leah Ndayisaba' })
  @IsString()
  by: string;

  @ApiProperty({ example: 'Signed weight slip received from warehouse.' })
  @IsString()
  text: string;
}

export class UpdateCaseStatusDto {
  @ApiProperty({ enum: CaseStatus, example: CaseStatus.RESOLVED })
  @IsEnum(CaseStatus)
  status: CaseStatus;
}
