import { Module } from '@nestjs/common';
import { DocumentAccessService } from './document-access.service.js';
import { DocumentStorageService } from './document-storage.service.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';
import { EvidenceController } from './evidence.controller.js';
import { EvidenceService } from './evidence.service.js';

@Module({
  controllers: [DocumentsController, EvidenceController],
  providers: [
    DocumentAccessService,
    DocumentStorageService,
    DocumentsService,
    EvidenceService,
  ],
  exports: [
    DocumentsService,
    EvidenceService,
    DocumentStorageService,
    DocumentAccessService,
  ],
})
export class DocumentsModule {}
