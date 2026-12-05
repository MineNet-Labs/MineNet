import { Global, Module } from '@nestjs/common';
import { ChainSyncService } from './chain/chain-sync.service.js';
import { ChainController } from './chain/chain.controller.js';
import { ChainService } from './chain/chain.service.js';
import { IpfsService } from './ipfs/ipfs.service.js';

/**
 * Web3 layer: reads Base L2 through viem, prepares (never signs) user
 * transactions, indexes contract events, and stores files on IPFS.
 */
@Global()
@Module({
  controllers: [ChainController],
  providers: [ChainService, ChainSyncService, IpfsService],
  exports: [ChainService, ChainSyncService, IpfsService],
})
export class Web3Module {}
