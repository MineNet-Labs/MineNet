import { ParticipantRole } from '@prisma/client';
import type { JwtService } from '@nestjs/jwt';
import { keccak256, toHex } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { ChainService } from '../web3/chain/chain.service.js';
import { AuthService } from './auth.service.js';

/** A wallet that has asked for a nonce, a Prisma stand-in and a chain that grants `held`. */
async function setup(held: ParticipantRole[] | 'unreachable') {
  const account = privateKeyToAccount(generatePrivateKey());
  const wallet = account.address.toLowerCase();
  const row = {
    id: 'u1',
    walletAddress: wallet,
    nonce: 'abc',
    roles: [ParticipantRole.MINER],
    organizationId: null,
  };
  const update = vi.fn(({ data }: { data: Record<string, unknown> }) =>
    Promise.resolve({ ...row, ...data }),
  );
  const prisma = {
    user: { findUnique: vi.fn().mockResolvedValue(row), update },
  } as unknown as PrismaService;
  const jwt = {
    signAsync: vi.fn().mockResolvedValue('token'),
  } as unknown as JwtService;
  const chain = {
    read: vi.fn((_c: string, _f: string, [role]: [string]) => {
      if (held === 'unreachable') return Promise.reject(new Error('rpc down'));
      const name = Object.values(ParticipantRole).find(
        (r) => keccak256(toHex(`${r}_ROLE`)) === role,
      );
      return Promise.resolve(!!name && held.includes(name));
    }),
  } as unknown as ChainService;
  const service = new AuthService(prisma, jwt, chain);
  const signature = await account.signMessage({
    message: 'Sign in to MineNet with nonce: abc',
  });
  return { service, update, wallet, signature };
}

describe('verifyWalletSignature', () => {
  it('gives a wallet the roles it holds on-chain', async () => {
    const { service, update, wallet, signature } = await setup([
      ParticipantRole.REGULATOR,
    ]);
    const res = await service.verifyWalletSignature({
      walletAddress: wallet,
      signature,
    });
    expect(update.mock.calls[0][0].data.roles).toEqual([
      ParticipantRole.REGULATOR,
    ]);
    expect(res.user.roles).toEqual([ParticipantRole.REGULATOR]);
  });

  it('keeps the stored roles when the wallet holds none on-chain', async () => {
    const { service, update, wallet, signature } = await setup([]);
    await service.verifyWalletSignature({ walletAddress: wallet, signature });
    expect(update.mock.calls[0][0].data.roles).toBeUndefined();
  });

  it('still signs in when the chain cannot be read', async () => {
    const { service, update, wallet, signature } = await setup('unreachable');
    const res = await service.verifyWalletSignature({
      walletAddress: wallet,
      signature,
    });
    expect(update.mock.calls[0][0].data.roles).toBeUndefined();
    expect(res.user.roles).toEqual([ParticipantRole.MINER]);
  });
});
