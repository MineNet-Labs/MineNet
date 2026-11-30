// Stand-in for the Coinbase CDP server SDK, which Base Account pulls in for
// server-side subscriptions and x402 payments. MineNet never calls them.
export class CdpClient {
  constructor() {
    throw new Error("Coinbase CDP server features are not available in MineNet.");
  }
}
