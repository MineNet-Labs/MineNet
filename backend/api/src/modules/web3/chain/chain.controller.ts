import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Address, Hex } from 'viem';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { Public } from '../../auth/guards/jwt-auth.guard.js';
import {
  PrepareTxDto,
  ReadContractDto,
  RecordTxDto,
} from '../dto/chain.dto.js';
import { IpfsService } from '../ipfs/ipfs.service.js';
import { checkAlignment } from './abi-alignment.js';
import { ChainSyncService } from './chain-sync.service.js';
import { ChainService } from './chain.service.js';
import { functionsOf, signatureOf } from './deployment.js';
import {
  certTypeId,
  idOf,
  jsonSafe,
  mineralId,
  refId,
  roleId,
  shortString,
} from './encoding.js';

@ApiTags('chain (Base L2)')
@Controller('chain')
export class ChainController {
  constructor(
    private readonly chain: ChainService,
    private readonly sync: ChainSyncService,
    private readonly ipfs: IpfsService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get('config')
  @ApiOperation({
    summary:
      'Network, contract addresses, indexer start block and IPFS gateway',
  })
  config() {
    const d = this.chain.deployment;
    return {
      network: d.network,
      chainId: d.chainId,
      explorer: d.explorer,
      startBlock: d.startBlock,
      deployedAt: d.deployedAt,
      commit: d.commit,
      contracts: d.contracts,
      ipfs: { provider: this.ipfs.providerName, gateway: this.ipfs.gateway },
      indexer: process.env.CHAIN_INDEXER_ENABLED === 'true',
    };
  }

  @Public()
  @Get('abi/:contract')
  @ApiOperation({
    summary: 'ABI of a deployed contract (same file as deployments/abi)',
  })
  abi(@Param('contract') contract: string) {
    const c = this.chain.contract(contract);
    return { name: c.name, address: c.address, abi: c.abi };
  }

  @Public()
  @Get('functions/:contract')
  @ApiOperation({
    summary: 'Write functions of a contract with their full signatures',
  })
  functions(@Param('contract') contract: string) {
    const c = this.chain.contract(contract);
    return functionsOf(c.abi).map((f) => ({
      signature: signatureOf(f),
      stateMutability: f.stateMutability,
      inputs: f.inputs,
    }));
  }

  @Public()
  @Get('ids')
  @ApiOperation({
    summary:
      'bytes32 ids exactly as the contracts compute them (?role=&mineral=&certType=&currency=&ref=&id=)',
  })
  @ApiQuery({ name: 'role', required: false, example: 'MINER' })
  @ApiQuery({ name: 'mineral', required: false, example: 'Cassiterite' })
  @ApiQuery({ name: 'certType', required: false, example: 'EXPORT_PERMIT' })
  @ApiQuery({ name: 'currency', required: false, example: 'RWF' })
  @ApiQuery({ name: 'ref', required: false, example: 'LOT-00101' })
  @ApiQuery({
    name: 'id',
    required: false,
    description: 'keccak256 of any string',
  })
  ids(
    @Query('role') role?: string,
    @Query('mineral') mineral?: string,
    @Query('certType') certType?: string,
    @Query('currency') currency?: string,
    @Query('ref') ref?: string,
    @Query('id') id?: string,
  ) {
    return {
      ...(role ? { role: { input: role, bytes32: roleId(role) } } : {}),
      ...(mineral
        ? { mineral: { input: mineral, bytes32: mineralId(mineral) } }
        : {}),
      ...(certType
        ? { certType: { input: certType, bytes32: certTypeId(certType) } }
        : {}),
      ...(currency
        ? {
            currency: {
              input: currency,
              bytes32: shortString(currency.toUpperCase()),
            },
          }
        : {}),
      ...(ref ? { ref: { input: ref, bytes32: refId(ref) } } : {}),
      ...(id ? { id: { input: id, bytes32: idOf(id) } } : {}),
    };
  }

  @Public()
  @Get('alignment')
  @ApiOperation({
    summary:
      'Backend endpoint -> contract function map, checked live against the deployed ABIs',
  })
  alignment() {
    return checkAlignment(this.chain.deployment);
  }

  @Post('tx/prepare')
  @ApiOperation({
    summary:
      'Encode a contract write for the user wallet to sign ({to, data}); simulates it when "from" is given',
  })
  prepare(@Body() dto: PrepareTxDto) {
    return this.chain.prepare({
      ...dto,
      from: dto.from as Address | undefined,
    });
  }

  @Public()
  @Post('read')
  @ApiOperation({ summary: 'Call a view function on a MineNet contract' })
  read(@Body() dto: ReadContractDto) {
    return this.chain.read(
      dto.contract,
      dto.functionName,
      dto.args ?? [],
      dto.signature,
    );
  }

  @Post('tx/record')
  @ApiOperation({
    summary:
      'Decode a mined transaction and sync it into the database (tokenIds, evidence anchors, passport events)',
  })
  record(@Body() dto: RecordTxDto) {
    return this.sync.recordTransaction(dto.txHash as Hex);
  }

  @Get('events')
  @ApiOperation({
    summary: 'Indexed contract events (?contract=&event=&txHash=&limit=)',
  })
  @ApiQuery({ name: 'contract', required: false })
  @ApiQuery({ name: 'event', required: false })
  @ApiQuery({ name: 'txHash', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  async events(
    @Query('contract') contract?: string,
    @Query('event') event?: string,
    @Query('txHash') txHash?: string,
    @Query('limit') limit?: string,
  ) {
    const rows = await this.prisma.chainEvent.findMany({
      where: { contractName: contract, eventName: event, txHash },
      orderBy: [{ blockNumber: 'desc' }, { logIndex: 'desc' }],
      take: Math.min(Number(limit ?? 50) || 50, 500),
    });
    return jsonSafe(rows);
  }

  @Get('indexer')
  @ApiOperation({ summary: 'Indexer cursor vs chain head' })
  async indexer() {
    const cursor = await this.prisma.indexerCursor.findUnique({
      where: { contractName: 'nest:all-contracts' },
    });
    const head = await this.chain.blockNumber().catch(() => null);
    return {
      enabled: process.env.CHAIN_INDEXER_ENABLED === 'true',
      lastBlock: cursor?.lastBlock.toString() ?? null,
      head: head?.toString() ?? null,
      lag: cursor && head ? (head - cursor.lastBlock).toString() : null,
    };
  }

  @Post('indexer/run')
  @ApiOperation({ summary: 'Run one indexer step now' })
  async runIndexer() {
    await this.sync.tick();
    return this.indexer();
  }

  @Public()
  @Get('tx/:txHash')
  @ApiOperation({
    summary: 'Decode a MineNet transaction (call + events) without storing it',
  })
  async tx(@Param('txHash') txHash: string) {
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash))
      throw new NotFoundException('Invalid tx hash');
    const { receipt, call, events } = await this.chain.inspectTransaction(
      txHash as Hex,
    );
    return jsonSafe({
      status: receipt.status,
      blockNumber: receipt.blockNumber,
      from: receipt.from,
      to: receipt.to,
      call,
      events,
    });
  }
}
