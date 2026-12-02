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
import { ApprovalStatus, ParticipantRole } from '@prisma/client';
import { Public } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../auth/guards/roles.guard.js';
import {
  CreateRoleRequestDto,
  DecideRoleRequestDto,
} from './dto/role-request.dto.js';
import { RoleRequestsService } from './role-requests.service.js';

@ApiTags('role-requests')
@Controller('access/role-requests')
export class RoleRequestsController {
  constructor(private readonly roleRequestsService: RoleRequestsService) {}

  @Public()
  @Post()
  @ApiOperation({
    summary:
      'Submit a public wallet/organization onboarding role request (/register)',
  })
  create(@Body() dto: CreateRoleRequestDto) {
    return this.roleRequestsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List onboarding role requests' })
  @ApiQuery({ name: 'walletAddress', required: false })
  @ApiQuery({ name: 'status', enum: ApprovalStatus, required: false })
  findAll(
    @Query('walletAddress') walletAddress?: string,
    @Query('status') status?: ApprovalStatus,
  ) {
    return this.roleRequestsService.findAll({ walletAddress, status });
  }

  @Patch(':id/decide')
  @Roles(ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({
    summary:
      'Approve or reject a role request (approval automatically grants the role to the wallet user)',
  })
  decide(@Param('id') id: string, @Body() dto: DecideRoleRequestDto) {
    return this.roleRequestsService.decide(id, dto);
  }
}
