import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  type Abi,
  type AbiFunction,
  type Address,
  type Chain,
  type Hex,
  type Log,
  type PublicClient,
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  decodeErrorResult,
  decodeEventLog,
  decodeFunctionData,
  defineChain,
  encodeFunctionData,
  http,
  isHex,
} from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { coerceArgs, jsonSafe } from './encoding.js';
import {
  type LoadedContract,
  type LoadedDeployment,
  functionsOf,
  loadDeployment,
  signatureOf,
} from './deployment.js';

export type DecodedEvent = {
  contractName: string;
  contractAddress: Address;
  eventName: string;
  args: Record<string, unknown>;
  blockNumber: bigint;
  txHash: Hex;
  logIndex: number;
};

export type PreparedTx = {
  chainId: number;
  to: Address;
  data: Hex;
  value: '0';
  contract: string;
  function: string;
  args: unknown;
  simulation?: { ok: true } | { ok: false; error: string; errorArgs?: unknown };
};

@Injectable()
export class ChainService {
  private readonly logger = new Logger(ChainService.name);
  private deploymentCache?: LoadedDeployment;
  private clientCache?: PublicClient;

  get deployment(): LoadedDeployment {
    this.deploymentCache ??= loadDeployment();
    return this.deploymentCache;
  }

  get chainId(): number {
    return this.deployment.chainId;
  }

  get client(): PublicClient {
    if (!this.clientCache) {
      const d = this.deployment;
      const rpc = process.env.BASE_RPC_URL ?? d.rpcUrl;
      const chain: Chain =
        d.chainId === baseSepolia.id
          ? baseSepolia
          : d.chainId === base.id
            ? base
            : defineChain({
                id: d.chainId,
                name: d.network,
                nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
                rpcUrls: { default: { http: [rpc] } },
              });
      this.clientCache = createPublicClient({
        chain,
        transport: http(rpc),
      }) as PublicClient;
    }
    return this.clientCache;
  }

  contract(name: string): LoadedContract {
    const c = this.deployment.byName.get(name);
    if (!c) {
      throw new NotFoundException(
        `Unknown contract "${name}". Known: ${[...this.deployment.byName.keys()].join(', ')}`,
      );
    }
    return c;
  }

  /** Picks the ABI function by name (and optional full signature for overloads). */
  findFunction(
    contract: LoadedContract,
    name: string,
    argCount?: number,
    signature?: string,
  ): AbiFunction {
    let fns = functionsOf(contract.abi).filter((f) => f.name === name);
    if (signature)
      fns = fns.filter((f) => signatureOf(f) === signature.replace(/\s/g, ''));
    if (fns.length > 1 && argCount !== undefined)
      fns = fns.filter((f) => f.inputs.length === argCount);
    if (fns.length === 0) {
      throw new BadRequestException(
        `${contract.name} has no function ${signature ?? name}`,
      );
    }
    if (fns.length > 1) {
      throw new BadRequestException(
        `${contract.name}.${name} is overloaded; pass "signature": one of ${fns.map(signatureOf).join(' | ')}`,
      );
    }
    return fns[0];
  }

  /**
   * Builds the calldata for a contract write. The API never signs: the
   * returned `{ to, data }` is handed to the user's wallet (wagmi / viem
   * `sendTransaction`). With `from`, the call is simulated first so a revert
   * comes back as the contract's custom error name (e.g. `LotPassport__Frozen`).
   */
  async prepare(input: {
    contract: string;
    functionName: string;
    args: unknown[];
    signature?: string;
    from?: Address;
  }): Promise<PreparedTx> {
    const c = this.contract(input.contract);
    const fn = this.findFunction(
      c,
      input.functionName,
      input.args.length,
      input.signature,
    );
    if (fn.stateMutability === 'view' || fn.stateMutability === 'pure') {
      throw new BadRequestException(
        `${fn.name} is read-only; use POST /chain/read`,
      );
    }
    let args: unknown[];
    try {
      args = coerceArgs(fn.inputs, input.args);
    } catch (e) {
      throw new BadRequestException(
        `${c.name}.${signatureOf(fn)}: ${(e as Error).message}`,
      );
    }
    const data = encodeFunctionData({ abi: [fn], functionName: fn.name, args });

    const tx: PreparedTx = {
      chainId: this.chainId,
      to: c.address,
      data,
      value: '0',
      contract: c.name,
      function: signatureOf(fn),
      args: jsonSafe(args),
    };

    if (input.from) {
      try {
        await this.client.call({ account: input.from, to: c.address, data });
        tx.simulation = { ok: true };
      } catch (e) {
        tx.simulation = { ok: false, ...this.describeRevert(e) };
      }
    }
    return tx;
  }

  async read(
    contractName: string,
    functionName: string,
    args: unknown[] = [],
    signature?: string,
  ) {
    const c = this.contract(contractName);
    const fn = this.findFunction(c, functionName, args.length, signature);
    let coerced: unknown[];
    try {
      coerced = coerceArgs(fn.inputs, args);
    } catch (e) {
      throw new BadRequestException(
        `${c.name}.${signatureOf(fn)}: ${(e as Error).message}`,
      );
    }
    try {
      const result = await this.client.readContract({
        address: c.address,
        abi: [fn],
        functionName: fn.name,
        args: coerced,
      });
      return jsonSafe(result);
    } catch (e) {
      const { error } = this.describeRevert(e);
      throw new BadRequestException(`${c.name}.${fn.name} reverted: ${error}`);
    }
  }

  /** Turns a viem error into the contract's custom error name when one is in the ABIs. */
  describeRevert(e: unknown): { error: string; errorArgs?: unknown } {
    if (e instanceof BaseError) {
      const reverted = e.walk(
        (x) => x instanceof ContractFunctionRevertedError,
      );
      if (
        reverted instanceof ContractFunctionRevertedError &&
        reverted.data?.errorName
      ) {
        return {
          error: reverted.data.errorName,
          errorArgs: jsonSafe(reverted.data.args),
        };
      }
      const withData = e.walk((x) => isHex((x as { data?: unknown }).data)) as {
        data?: Hex;
      } | null;
      if (withData?.data) {
        for (const c of this.deployment.byName.values()) {
          try {
            const d = decodeErrorResult({ abi: c.abi, data: withData.data });
            return { error: d.errorName, errorArgs: jsonSafe(d.args) };
          } catch {
            /* not this contract's error */
          }
        }
      }
      return { error: e.shortMessage };
    }
    return { error: (e as Error).message };
  }

  /** Decodes the logs emitted by MineNet contracts; foreign logs are skipped. */
  decodeLogs(logs: Log[]): DecodedEvent[] {
    const out: DecodedEvent[] = [];
    for (const log of logs) {
      const c = this.deployment.byAddress.get(log.address.toLowerCase());
      if (
        !c ||
        log.blockNumber === null ||
        log.transactionHash === null ||
        log.logIndex === null
      )
        continue;
      try {
        const decoded = decodeEventLog({
          abi: c.abi,
          data: log.data,
          topics: log.topics,
          strict: false,
        });
        out.push({
          contractName: c.name,
          contractAddress: c.address,
          eventName: decoded.eventName ?? 'Unknown',
          args: (decoded.args ?? {}) as Record<string, unknown>,
          blockNumber: log.blockNumber,
          txHash: log.transactionHash,
          logIndex: log.logIndex,
        });
      } catch {
        this.logger.debug(
          `Undecodable log ${log.transactionHash}:${log.logIndex}`,
        );
      }
    }
    return out;
  }

  /** Fetches a mined transaction, decodes what it called and what it emitted. */
  async inspectTransaction(txHash: Hex) {
    let receipt;
    try {
      receipt = await this.client.getTransactionReceipt({ hash: txHash });
    } catch {
      throw new NotFoundException(
        `Transaction ${txHash} is not mined yet (or not on chain ${this.chainId})`,
      );
    }
    const tx = await this.client
      .getTransaction({ hash: txHash })
      .catch(() => null);
    let call: { contract: string; function: string; args: unknown } | null =
      null;
    const target = receipt.to
      ? this.deployment.byAddress.get(receipt.to.toLowerCase())
      : undefined;
    if (tx && target) {
      try {
        const d = decodeFunctionData({
          abi: target.abi as Abi,
          data: tx.input,
        });
        call = {
          contract: target.name,
          function: d.functionName,
          args: jsonSafe(d.args),
        };
      } catch {
        /* not a direct MineNet call (e.g. via a smart account) */
      }
    }
    return {
      receipt,
      call,
      events: this.decodeLogs(receipt.logs as Log[]),
    };
  }

  async blockNumber(): Promise<bigint> {
    try {
      return await this.client.getBlockNumber();
    } catch (e) {
      throw new ServiceUnavailableException(
        `RPC unavailable: ${(e as Error).message}`,
      );
    }
  }
}
