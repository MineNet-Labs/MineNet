import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { Hex } from 'viem';
import { paginateArray, parsePagination } from '../../common/pagination.js';
import { Public } from '../auth/guards/jwt-auth.guard.js';
import {
  accessContextOf,
  type AuthedRequest,
} from './document-access.service.js';
import { ConfirmAnchorDto, CreateEvidenceDto } from './dto/document.dto.js';
import { EvidenceService } from './evidence.service.js';

@ApiTags('evidence (IPFS ↔ chain)')
@Controller('evidence')
export class EvidenceController {
  constructor(private readonly evidence: EvidenceService) {}

  @Post()
  @ApiOperation({
    summary:
      'Bundle documents and/or data into a manifest pinned to IPFS; returns the bytes32 anchorHash to pass as docsHash / reportHash / evidenceHash / termsHash',
  })
  async create(@Body() dto: CreateEvidenceDto, @Req() req: AuthedRequest) {
    return this.evidence.serialize(
      await this.evidence.createAs(dto, accessContextOf(req)),
    );
  }

  @Get()
  @ApiOperation({
    summary: 'List evidence bundles (?lotId=&organizationId=&kind=&anchored=)',
  })
  @ApiQuery({ name: 'lotId', required: false })
  @ApiQuery({ name: 'organizationId', required: false })
  @ApiQuery({ name: 'kind', required: false })
  @ApiQuery({ name: 'anchored', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async findAll(
    @Req() req: AuthedRequest,
    @Query('lotId') lotId?: string,
    @Query('organizationId') organizationId?: string,
    @Query('kind') kind?: string,
    @Query('anchored') anchored?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.evidence.findAll(
      {
        lotId,
        organizationId,
        kind,
        anchored: anchored === undefined ? undefined : anchored === 'true',
      },
      accessContextOf(req),
    );
    return paginateArray(
      rows.map((r) => this.evidence.serialize(r)),
      parsePagination(page, limit),
    );
  }

  @Public()
  @Get('resolve/:ref')
  @ApiOperation({
    summary:
      'Public verifier: bytes32 read from a contract (or a CID) -> manifest from IPFS, hash check and on-chain status',
  })
  resolve(@Param('ref') ref: string) {
    return this.evidence.resolve(ref);
  }

  @Post(':ref/confirm')
  @ApiOperation({
    summary:
      'After the wallet sends the transaction: decode its receipt and mark the anchor as on-chain',
  })
  confirm(@Param('ref') ref: string, @Body() dto: ConfirmAnchorDto) {
    return this.evidence.confirm(ref, dto.txHash as Hex);
  }

  @Get(':ref/files/:index')
  @ApiOperation({
    summary: 'Fetch file #index of a bundle from IPFS, verify and decrypt it',
  })
  async file(
    @Param('ref') ref: string,
    @Param('index', ParseIntPipe) index: number,
    @Req() req: AuthedRequest,
    @Res() res: Response,
  ) {
    const { doc, buffer } = await this.evidence.fileOf(
      ref,
      index,
      accessContextOf(req),
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(doc.fileName)}"`,
    );
    res.send(buffer);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an evidence bundle by id' })
  async findOne(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.evidence.serialize(
      await this.evidence.findOne(id, accessContextOf(req)),
    );
  }
}
