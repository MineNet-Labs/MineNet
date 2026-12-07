import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module.js';
import { LotsChainController } from './lots-chain.controller.js';
import { LotsController } from './lots.controller.js';
import { LotsService } from './lots.service.js';
import { TransfersController } from './transfers.controller.js';
import { TransfersService } from './transfers.service.js';

@Module({
  imports: [DocumentsModule],
  controllers: [LotsController, LotsChainController, TransfersController],
  providers: [LotsService, TransfersService],
  exports: [LotsService, TransfersService],
})
export class TraceabilityModule {}
