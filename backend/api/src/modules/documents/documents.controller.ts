import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { paginateArray, parsePagination } from '../../common/pagination.js';
import {
  accessContextOf,
  type AuthedRequest,
} from './document-access.service.js';
import {
  DocumentsService,
  type UploadedFileLike,
} from './documents.service.js';
import {
  UploadDocumentDto,
  VerifyDocumentHashDto,
} from './dto/document.dto.js';

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Upload a document to IPFS (encrypted unless PUBLIC); returns CID, SHA-256 & keccak256 hashes and, for lot documents, the evidence anchor to put on-chain',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'docType', 'uploadedBy'],
      properties: {
        file: { type: 'string', format: 'binary' },
        docType: { type: 'string', example: 'Certificate' },
        uploadedBy: { type: 'string', example: 'Jean Uwimana' },
        organizationId: { type: 'string' },
        lotId: { type: 'string' },
        visibility: { type: 'string', enum: ['PRIVATE', 'PUBLIC'] },
      },
    },
  })
  upload(
    @UploadedFile() file: UploadedFileLike | undefined,
    @Body() dto: UploadDocumentDto,
    @Req() req: AuthedRequest,
  ) {
    return this.documentsService.upload(file, dto, accessContextOf(req));
  }

  @Get()
  @ApiOperation({
    summary: 'List the documents you can open (optional ?page=&limit=&search=)',
  })
  @ApiQuery({ name: 'organizationId', required: false })
  @ApiQuery({ name: 'lotId', required: false })
  @ApiQuery({ name: 'docType', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 6 })
  async findAll(
    @Req() req: AuthedRequest,
    @Query('organizationId') organizationId?: string,
    @Query('lotId') lotId?: string,
    @Query('docType') docType?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    let rows = await this.documentsService.findAll(
      { organizationId, lotId, docType },
      accessContextOf(req),
    );
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (d) =>
          d.fileName.toLowerCase().includes(q) ||
          d.docType.toLowerCase().includes(q),
      );
    }
    return paginateArray(rows, parsePagination(page, limit));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document metadata and cryptographic hashes' })
  findOne(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.documentsService.findOne(id, accessContextOf(req));
  }

  @Get(':id/preview')
  @ApiOperation({
    summary:
      'What the file holds (text excerpt, table rows, JSON keys, image size, PDF pages), where it belongs and whether its hashes match. Access-checked and logged',
  })
  preview(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.documentsService.preview(id, accessContextOf(req));
  }

  @Get(':id/preview/content')
  @ApiOperation({
    summary:
      'The file for in-browser display (PDF, PNG, JPEG, GIF, WebP, text). Other types: 415. Access-checked and logged',
  })
  async previewContent(
    @Param('id') id: string,
    @Req() req: AuthedRequest,
    @Res() res: Response,
  ) {
    const { fileName, contentType, buffer } =
      await this.documentsService.previewContent(id, accessContextOf(req));
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(fileName)}"`,
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Opened directly, the response can't run scripts or be framed elsewhere.
    // PDFs are left out of the sandbox: browsers' PDF viewers refuse to run in one.
    if (!contentType.startsWith('application/pdf')) {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox; frame-ancestors 'self'",
      );
    }
    res.send(buffer);
  }

  @Get(':id/access-log')
  @ApiOperation({
    summary:
      'Audit trail of who viewed, downloaded or was refused this document (owner organisation, ADMIN, REGULATOR, AUDITOR)',
  })
  accessLog(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.documentsService.accessLog(id, accessContextOf(req));
  }

  @Get(':id/download')
  @ApiOperation({
    summary:
      'Decrypt and download the original document (access-checked and logged)',
  })
  async download(
    @Param('id') id: string,
    @Req() req: AuthedRequest,
    @Res() res: Response,
  ) {
    const { fileName, mimeType, buffer } = await this.documentsService.download(
      id,
      accessContextOf(req),
    );
    // Decrypted private content must not be kept by browsers or proxies.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(fileName)}"`,
    );
    res.send(buffer);
  }

  @Post(':id/pin')
  @ApiOperation({ summary: 'Move a pre-IPFS (local disk) document onto IPFS' })
  pin(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.documentsService.pin(id, accessContextOf(req));
  }

  @Post(':id/verify')
  @ApiOperation({
    summary:
      'Verify a SHA-256 / keccak256 hash or CID against the stored document',
  })
  verify(
    @Param('id') id: string,
    @Body() dto: VerifyDocumentHashDto,
    @Req() req: AuthedRequest,
  ) {
    return this.documentsService.verify(id, dto, accessContextOf(req));
  }

  @Delete(':id')
  @ApiOperation({
    summary:
      'Delete a document (refused if it is in an evidence bundle anchored on-chain); private files are crypto-shredded',
  })
  remove(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.documentsService.remove(id, accessContextOf(req));
  }
}
