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
import { LotStatus, ParticipantRole } from '@prisma/client';
import {
  paginateArray,
  parsePagination,
} from '../../common/pagination.js';
import { Roles } from '../auth/guards/roles.guard.js';
import { CreateLotEventDto } from './dto/create-lot-event.dto.js';
import { CreateLotDto } from './dto/create-lot.dto.js';
import {
  SplitLotDto,
  ToggleLotFreezeDto,
  UpdateLotDto,
} from './dto/update-lot.dto.js';
import { LotsService } from './lots.service.js';

@ApiTags('mineral-lots')
@Controller('lots')
export class LotsController {
  constructor(private readonly lotsService: LotsService) {}

  @Post()
  @Roles(ParticipantRole.MINER, ParticipantRole.ADMIN)
  @ApiOperation({
    summary:
      'Register a new mineral lot (MINER; licence-gated; creates initial REGISTERED passport event)',
  })
  create(@Body() dto: CreateLotDto) {
    return this.lotsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List mineral lots (optional ?page=&limit=&search=)' })
  @ApiQuery({ name: 'organizationId', required: false })
  @ApiQuery({ name: 'siteId', required: false })
  @ApiQuery({ name: 'status', enum: LotStatus, required: false })
  @ApiQuery({ name: 'mineralType', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAll(
    @Query('organizationId') organizationId?: string,
    @Query('siteId') siteId?: string,
    @Query('status') status?: LotStatus,
    @Query('mineralType') mineralType?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    let rows = await this.lotsService.findAll({
      organizationId,
      siteId,
      status,
      mineralType,
    });
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (l) =>
          l.lotCode.toLowerCase().includes(q) ||
          l.mineralType.toLowerCase().includes(q),
      );
    }
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get mineral lot details with full passport timeline & documents',
  })
  findOne(@Param('id') id: string) {
    return this.lotsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update lot metadata (grade, status, wallets, tokenId)' })
  update(@Param('id') id: string, @Body() dto: UpdateLotDto) {
    return this.lotsService.update(id, dto);
  }

  @Get(':id/events')
  @ApiOperation({ summary: 'Get append-only passport event timeline for a lot' })
  getEvents(@Param('id') id: string) {
    return this.lotsService.getPassportEvents(id);
  }

  @Post(':id/events')
  @ApiOperation({ summary: 'Append a signed event to a lot passport' })
  appendEvent(@Param('id') id: string, @Body() dto: CreateLotEventDto) {
    return this.lotsService.appendEvent(id, dto);
  }

  @Patch(':id/freeze')
  @Roles(ParticipantRole.REGULATOR, ParticipantRole.ADMIN)
  @ApiOperation({
    summary: 'Freeze or unfreeze a lot (REGULATOR; regulator hold + passport event)',
  })
  toggleFreeze(@Param('id') id: string, @Body() dto: ToggleLotFreezeDto) {
    return this.lotsService.toggleFreeze(id, dto);
  }

  @Post(':id/split')
  @Roles(
    ParticipantRole.MINER,
    ParticipantRole.PROCESSOR,
    ParticipantRole.REFINERY,
    ParticipantRole.ADMIN,
  )
  @ApiOperation({
    summary:
      'Split an INSPECTED lot into child lots (mass-balance enforced; mirrors SupplyChain.splitLot)',
  })
  splitLot(@Param('id') id: string, @Body() dto: SplitLotDto) {
    return this.lotsService.splitLot(id, dto);
  }
}
