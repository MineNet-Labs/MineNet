import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { OrgStatus, ParticipantRole } from '@prisma/client';
import {
  paginateArray,
  parsePagination,
} from '../../common/pagination.js';
import { Roles } from '../auth/guards/roles.guard.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import {
  RequestLicenceRenewalDto,
  UpdateOrganizationDto,
  UpdateOrganizationStatusDto,
} from './dto/update-organization.dto.js';
import { OrganizationsService } from './organizations.service.js';

@ApiTags('organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new organization' })
  create(@Body() dto: CreateOrganizationDto) {
    return this.organizationsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all organizations (optional ?page=&limit=&search=)' })
  @ApiQuery({ name: 'status', enum: OrgStatus, required: false })
  @ApiQuery({ name: 'kind', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAll(
    @Query('status') status?: OrgStatus,
    @Query('kind') kind?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    let rows = await this.organizationsService.findAll({ status, kind });
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          (o.licenceNumber ?? '').toLowerCase().includes(q) ||
          (o.rdbNumber ?? '').toLowerCase().includes(q),
      );
    }
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an organization and its mine sites' })
  findOne(@Param('id') id: string) {
    return this.organizationsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update organization details' })
  update(@Param('id') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.organizationsService.update(id, dto);
  }

  @Patch(':id/status')
  @Roles(ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({ summary: 'Update regulator validation status (REGULATOR / ADMIN)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrganizationStatusDto,
  ) {
    return this.organizationsService.updateStatus(id, dto.status);
  }

  @Post(':id/renewal-request')
  @ApiOperation({
    summary: 'Submit a licence renewal request for an organization',
  })
  requestLicenceRenewal(
    @Param('id') id: string,
    @Body() dto: RequestLicenceRenewalDto,
  ) {
    return this.organizationsService.requestLicenceRenewal(id, dto.note);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an organization' })
  remove(@Param('id') id: string) {
    return this.organizationsService.remove(id);
  }
}
