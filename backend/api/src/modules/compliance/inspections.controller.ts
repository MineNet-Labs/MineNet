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
import { InspectionStatus, ParticipantRole } from '@prisma/client';
import {
  paginateArray,
  parsePagination,
} from '../../common/pagination.js';
import { Roles } from '../auth/guards/roles.guard.js';
import {
  AssignInspectorDto,
  CreateInspectionDto,
  SubmitInspectionResultDto,
} from './dto/inspection.dto.js';
import { InspectionsService } from './inspections.service.js';

@ApiTags('inspections')
@Controller('inspections')
export class InspectionsController {
  constructor(private readonly inspectionsService: InspectionsService) {}

  @Post()
  @ApiOperation({
    summary: 'Request an inspection for a mineral lot (appends passport event)',
  })
  create(@Body() dto: CreateInspectionDto) {
    return this.inspectionsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List inspections (optional ?page=&limit=)' })
  @ApiQuery({ name: 'lotId', required: false })
  @ApiQuery({ name: 'status', enum: InspectionStatus, required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAll(
    @Query('lotId') lotId?: string,
    @Query('status') status?: InspectionStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.inspectionsService.findAll({ lotId, status });
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get inspection details' })
  findOne(@Param('id') id: string) {
    return this.inspectionsService.findOne(id);
  }

  @Patch(':id/assign')
  @Roles(ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Assign an inspector to an inspection (REGULATOR / ADMIN)' })
  assign(@Param('id') id: string, @Body() dto: AssignInspectorDto) {
    return this.inspectionsService.assignInspector(id, dto);
  }

  @Patch(':id/result')
  @Roles(ParticipantRole.INSPECTOR, ParticipantRole.ADMIN)
  @ApiOperation({
    summary:
      'Submit inspection assay result (INSPECTOR; updates lot status & appends INSPECTED passport event)',
  })
  submitResult(
    @Param('id') id: string,
    @Body() dto: SubmitInspectionResultDto,
  ) {
    return this.inspectionsService.submitResult(id, dto);
  }
}
