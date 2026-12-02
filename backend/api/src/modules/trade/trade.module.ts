import { Module } from '@nestjs/common';
import { EscrowController } from './escrow.controller.js';
import { EscrowService } from './escrow.service.js';
import { MarketplaceController } from './marketplace.controller.js';
import { MarketplaceService } from './marketplace.service.js';
import { TradeOpsController } from './trade-ops.controller.js';
import { TradeOpsService } from './trade-ops.service.js';

@Module({
  controllers: [MarketplaceController, EscrowController, TradeOpsController],
  providers: [MarketplaceService, EscrowService, TradeOpsService],
  exports: [MarketplaceService, EscrowService, TradeOpsService],
})
export class TradeModule {}
