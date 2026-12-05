import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ParticipantRole, StorageVisibility } from '@prisma/client';
import { IsArray, IsIn, IsOptional, IsString, Matches } from 'class-validator';
import type { Address } from 'viem';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Public } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../auth/guards/roles.guard.js';
import { EvidenceService } from '../documents/evidence.service.js';
import { PASSPORT_EVENT_TYPES } from '../web3/chain/chain-sync.service.js';
import { ChainService } from '../web3/chain/chain.service.js';
import { mineralId, pctToBps, refId } from '../web3/chain/encoding.js';

/** PassportLib.LotStatus (uint8) -> Prisma LotStatus. */
const CHAIN_LOT_STATUS = [
  null,
  'REGISTERED',
  'INSPECTED',
  'REJECTED',
  'CONSUMED',
] as const;

export class PrepareRegisterDto {
  @ApiPropertyOptional({
    type: [String],
    description:
      'Lot documents (licence, assay, photos) for the docsHash bundle',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];

  @ApiPropertyOptional({
    description: 'Miner wallet that will sign; enables simulation',
  })
  @IsOptional()
  @Matches(/^0x[0-9a-fA-F]{40}$/)
  from?: string;

  @ApiPropertyOptional({
    enum: ['passport', 'site'],
    default: 'passport',
    description:
      'passport: the company calls LotPassport.registerLot. site: site staff call SiteOperations.registerLotAtSite (needs company + sealHashes)',
  })
  @IsOptional()
  @IsIn(['passport', 'site'])
  via?: 'passport' | 'site';

  @ApiPropertyOptional({ description: 'Company account (via=site)' })
  @IsOptional()
  @Matches(/^0x[0-9a-fA-F]{40}$/)
  company?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'bytes32 bag seal hashes (via=site)',
  })
  @IsOptional()
  @IsArray()
  @Matches(/^0x[0-9a-fA-F]{64}$/, { each: true })
  sealHashes?: string[];
}

@ApiTags('chain (Base L2)')
@Controller('chain/lots')
export class LotsChainController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chain: ChainService,
    private readonly evidence: EvidenceService,
  ) {}

  @Post(':id/prepare-register')
  @Roles(ParticipantRole.MINER, ParticipantRole.ADMIN)
  @ApiOperation({
    summary:
      'Bundle the lot documents on IPFS and encode registerLot(lotId, mineralType, grams, siteId, docsHash) from the database for the wallet to sign',
  })
  async prepareRegister(
    @Param('id') id: string,
    @Body() dto: PrepareRegisterDto,
  ) {
    const lot = await this.prisma.mineralLot.findUnique({
      where: { id },
      include: {
        site: true,
        events: { where: { eventType: 'REGISTERED' }, take: 1 },
      },
    });
    if (!lot) throw new NotFoundException(`Mineral lot ${id} not found`);
    if (lot.tokenId !== null) {
      throw new UnprocessableEntityException(
        `Lot already minted as token ${lot.tokenId}`,
      );
    }
    if (!lot.lotIdBytes32) {
      // Lots registered before chain linkage existed: derive the id the same way create() does.
      lot.lotIdBytes32 = refId(lot.lotCode);
      await this.prisma.mineralLot.update({
        where: { id },
        data: { lotIdBytes32: lot.lotIdBytes32 },
      });
    }
    if (!lot.site?.chainSiteId) {
      throw new UnprocessableEntityException(
        `Site ${lot.site?.code ?? '?'} is not linked to MineSiteRegistry yet (no chainSiteId). Register and validate it on-chain first; the indexer links it from SiteRegistered.`,
      );
    }

    const documentIds =
      dto.documentIds ??
      (
        await this.prisma.document.findMany({
          where: { lotId: id },
          select: { id: true },
        })
      ).map((d) => d.id);
    const docs = await this.prisma.document.findMany({
      where: { id: { in: documentIds } },
    });

    const evidence = await this.evidence.create({
      kind: 'LOT_REGISTRATION',
      documentIds,
      lotId: id,
      visibility:
        docs.every((d) => !d.encrypted) && docs.length
          ? StorageVisibility.PUBLIC
          : StorageVisibility.PRIVATE,
      data: {
        lotCode: lot.lotCode,
        mineralType: lot.mineralType,
        quantityGrams: lot.quantityGrams.toString(),
        declaredGradeBps: lot.gradePct != null ? pctToBps(lot.gradePct) : null,
        siteCode: lot.site.code,
      },
    });

    // The on-chain Registration event will carry this docsHash; point the Web2
    // REGISTERED event at it so the indexer can confirm it.
    const reg = lot.events[0];
    if (reg && !reg.txHash) {
      await this.prisma.lotEvent.update({
        where: { id: reg.id },
        data: { dataHash: evidence.anchorHash },
      });
    }

    const common = [
      lot.lotIdBytes32,
      mineralId(lot.mineralType),
      lot.quantityGrams.toString(),
      lot.site.chainSiteId.toString(),
      evidence.anchorHash,
    ];
    const tx =
      dto.via === 'site'
        ? await this.chain.prepare({
            contract: 'SiteOperations',
            functionName: 'registerLotAtSite',
            args: [
              dto.company ?? lot.ownerWallet,
              ...common,
              dto.sealHashes ?? [],
            ],
            from: dto.from as Address | undefined,
          })
        : await this.chain.prepare({
            contract: 'LotPassport',
            functionName: 'registerLot',
            args: common,
            from: dto.from as Address | undefined,
          });

    return {
      evidence: this.evidence.serialize(evidence),
      tx,
      next: 'Send tx with the wallet, then POST /chain/tx/record {txHash}: the lot gets its tokenId and the anchor is marked on-chain.',
    };
  }

  @Public()
  @Get(':id/passport')
  @ApiOperation({
    summary:
      'On-chain passport vs database: status, weight, custodian and every event dataHash resolved to its IPFS evidence',
  })
  async passport(@Param('id') id: string) {
    const lot = await this.prisma.mineralLot.findUnique({
      where: { id },
      include: { events: { orderBy: { occurredAt: 'asc' } } },
    });
    if (!lot) throw new NotFoundException(`Mineral lot ${id} not found`);
    if (lot.tokenId === null) {
      return {
        lotId: id,
        minted: false,
        note: 'Not on-chain yet: use POST /chain/lots/:id/prepare-register',
      };
    }
    const tokenId = lot.tokenId.toString();

    const onChain = (await this.chain.read('LotPassport', 'getLot', [
      tokenId,
    ])) as {
      lotId: string;
      mineralType: string;
      quantity: string;
      status: number;
      regulatorHold: boolean;
      openFlags: number;
      custodian: string;
    };
    const events = (await this.chain.read('LotPassport', 'getEvents', [
      tokenId,
      '0',
      '200',
    ])) as {
      eventType: number;
      timestamp: string;
      actor: string;
      counterparty: string;
      dataHash: string;
      corrects: string;
    }[];

    const hashes = events.map((e) => e.dataHash.toLowerCase());
    const evidence = await this.prisma.evidence.findMany({
      where: { anchorHash: { in: hashes } },
    });

    const chainStatus = CHAIN_LOT_STATUS[onChain.status] ?? null;
    const checks = {
      lotId: onChain.lotId.toLowerCase() === lot.lotIdBytes32?.toLowerCase(),
      mineralType:
        onChain.mineralType.toLowerCase() ===
        mineralId(lot.mineralType).toLowerCase(),
      quantityGrams: onChain.quantity === lot.quantityGrams.toString(),
      status: chainStatus === lot.status,
      regulatorHold: onChain.regulatorHold === lot.regulatorHold,
      openFlags: onChain.openFlags === lot.openFlags,
      custodian:
        onChain.custodian.toLowerCase() === lot.custodianWallet.toLowerCase(),
    };

    return {
      lotId: id,
      lotCode: lot.lotCode,
      tokenId,
      minted: true,
      inSync: Object.values(checks).every(Boolean),
      checks,
      onChain: { ...onChain, status: chainStatus },
      timeline: events.map((e, index) => {
        const ev = evidence.find(
          (x) => x.anchorHash === e.dataHash.toLowerCase(),
        );
        const web2 = lot.events.find(
          (x) => x.dataHash.toLowerCase() === e.dataHash.toLowerCase(),
        );
        return {
          index,
          type: PASSPORT_EVENT_TYPES[e.eventType] ?? e.eventType,
          at: new Date(Number(e.timestamp) * 1000).toISOString(),
          actor: e.actor,
          counterparty: e.counterparty,
          dataHash: e.dataHash,
          evidence: ev
            ? {
                id: ev.id,
                kind: ev.kind,
                cid: ev.manifestCid,
                visibility: ev.visibility,
                resolve: `/api/v1/evidence/resolve/${ev.anchorHash}`,
              }
            : null,
          web2EventId: web2?.id ?? null,
        };
      }),
      web2Only: lot.events
        .filter((x) => !hashes.includes(x.dataHash.toLowerCase()))
        .map((x) => ({
          id: x.id,
          eventType: x.eventType,
          occurredAt: x.occurredAt,
          dataHash: x.dataHash,
        })),
    };
  }
}
