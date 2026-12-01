import { simHash } from "./chain";

/** A stable, full-length demo wallet address for a name (until real wallets are connected). */
export const demoAddress = (seed: string) => `0x${simHash(`wallet|${seed}`).slice(2, 42)}`;
