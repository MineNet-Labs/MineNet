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
  AuditStatus,
  CaseStatus,
  ComplianceRating,
  FacilityStatus,
  ParticipantRole,
  VerifyStatus,
} from '@prisma/client';
import {
  paginateArray,
  parsePagination,
} from '../../common/pagination.js';
import { Roles } from '../auth/guards/roles.guard.js';
import {
  AddCaseNoteDto,
  CompleteAuditDto,
  CreateAuditDto,
  CreateComplianceCaseDto,
  CreateFacilityDto,
  CreateVerificationDto,
  DecideVerificationDto,
  UpdateCaseStatusDto,
  UpdateFacilityComplianceDto,
} from './dto/oversight.dto.js';
import { OversightService } from './oversight.service.js';

@ApiTags('compliance-oversight')
@Controller('compliance')
export class OversightController {
  constructor(private readonly oversightService: OversightService) {}

  /* ------------------------------------------------------------ Facilities */

  @Post('facilities')
  @Roles(ParticipantRole.REGULATOR, ParticipantRole.AUDITOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Register a monitored facility for compliance oversight' })
  createFacility(@Body() dto: CreateFacilityDto) {
    return this.oversightService.createFacility(dto);
  }

  @Get('facilities')
  @ApiOperation({ summary: 'List monitored facilities (optional ?page=&limit=&search=)' })
  @ApiQuery({ name: 'status', enum: FacilityStatus, required: false })
  @ApiQuery({ name: 'compliance', enum: ComplianceRating, required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllFacilities(
    @Query('status') status?: FacilityStatus,
    @Query('compliance') compliance?: ComplianceRating,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    let rows = await this.oversightService.findAllFacilities({
      status,
      compliance,
    });
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.code.toLowerCase().includes(q) ||
          f.operator.toLowerCase().includes(q),
      );
    }
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('facilities/:id')
  @Roles(ParticipantRole.REGULATOR, ParticipantRole.AUDITOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Update facility operational or compliance rating' })
  updateFacility(
    @Param('id') id: string,
    @Body() dto: UpdateFacilityComplianceDto,
  ) {
    return this.oversightService.updateFacility(id, dto);
  }

  /* ----------------------------------------------------- Compliance Audits */

  @Post('audits')
  @Roles(ParticipantRole.AUDITOR, ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Schedule a compliance audit on a facility' })
  createAudit(@Body() dto: CreateAuditDto) {
    return this.oversightService.createAudit(dto);
  }

  @Get('audits')
  @ApiOperation({ summary: 'List compliance audits (optional ?page=&limit=)' })
  @ApiQuery({ name: 'facilityId', required: false })
  @ApiQuery({ name: 'status', enum: AuditStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllAudits(
    @Query('facilityId') facilityId?: string,
    @Query('status') status?: AuditStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.oversightService.findAllAudits({
      facilityId,
      status,
    });
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('audits/:id/complete')
  @Roles(ParticipantRole.AUDITOR, ParticipantRole.INSPECTOR, ParticipantRole.ADMIN)
  @ApiOperation({
    summary:
      'Complete a compliance audit (PASS/FAIL; automatically updates facility compliance rating)',
  })
  completeAudit(@Param('id') id: string, @Body() dto: CompleteAuditDto) {
    return this.oversightService.completeAudit(id, dto);
  }

  /* ------------------------------------------------ Document Verifications */

  @Post('verifications')
  @ApiOperation({
    summary: 'Submit a certificate/report for compliance verification',
  })
  createVerification(@Body() dto: CreateVerificationDto) {
    return this.oversightService.createVerification(dto);
  }

  @Get('verifications')
  @ApiOperation({ summary: 'List certificate & document verifications (optional ?page=&limit=)' })
  @ApiQuery({ name: 'status', enum: VerifyStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllVerifications(
    @Query('status') status?: VerifyStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.oversightService.findAllVerifications(status);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Patch('verifications/:id/decide')
  @Roles(ParticipantRole.AUDITOR, ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Approve, reject, or review a document verification' })
  decideVerification(
    @Param('id') id: string,
    @Body() dto: DecideVerificationDto,
  ) {
    return this.oversightService.decideVerification(id, dto);
  }

  /* ------------------------------------------------------ Compliance Cases */

  @Post('cases')
  @ApiOperation({ summary: 'Open a compliance case / issue' })
  createCase(@Body() dto: CreateComplianceCaseDto) {
    return this.oversightService.createCase(dto);
  }

  @Get('cases')
  @ApiOperation({ summary: 'List compliance cases (optional ?page=&limit=)' })
  @ApiQuery({ name: 'status', enum: CaseStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAllCases(
    @Query('status') status?: CaseStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.oversightService.findAllCases(status);
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Post('cases/:id/notes')
  @ApiOperation({ summary: 'Append an audit note to a compliance case' })
  addCaseNote(@Param('id') id: string, @Body() dto: AddCaseNoteDto) {
    return this.oversightService.addCaseNote(id, dto);
  }

  @Patch('cases/:id/status')
  @Roles(ParticipantRole.AUDITOR, ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Update compliance case status (escalate / resolve / close)' })
  updateCaseStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCaseStatusDto,
  ) {
    return this.oversightService.updateCaseStatus(id, dto.status);
  }
}
