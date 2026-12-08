import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';

/** Requests one client may make per window. */
export const RATE_LIMIT = 120;
/** Length of the window, in milliseconds. */
export const RATE_WINDOW_MS = 60_000;

type Window = { start: number; count: number };

type Req = {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
};
type Res = { setHeader(name: string, value: string | number): void };

/**
 * Global per-client rate limit: at most RATE_LIMIT requests per
 * RATE_WINDOW_MS, keyed by client IP (the first `x-forwarded-for` hop, as set
 * by Vercel's edge). Over the limit the request fails with 429 and a
 * `Retry-After` header.
 *
 * Replaces @nestjs/throttler, which is CommonJS and `require()`s the ESM-only
 * @nestjs/common 12, which Vercel's function runtime cannot load. Counts are
 * kept per instance, as the throttler's default in-memory store did.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, Window>();
  private lastSweep = 0;

  /**
   * @param context The request being handled.
   * @returns true when the client is under the limit.
   * @throws HttpException 429 when the client is over the limit.
   */
  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const http = context.switchToHttp();
    const req = http.getRequest<Req>();
    const res = http.getResponse<Res>();
    const now = Date.now();
    this.sweep(now);

    const key = clientKey(req);
    let w = this.windows.get(key);
    if (!w || now - w.start >= RATE_WINDOW_MS) {
      w = { start: now, count: 0 };
      this.windows.set(key, w);
    }
    w.count += 1;

    const remaining = Math.max(0, RATE_LIMIT - w.count);
    const resetSec = Math.ceil((w.start + RATE_WINDOW_MS - now) / 1000);
    res.setHeader('X-RateLimit-Limit', RATE_LIMIT);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', resetSec);

    if (w.count > RATE_LIMIT) {
      res.setHeader('Retry-After', resetSec);
      throw new HttpException(
        'Too many requests, try again shortly.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }

  /** Drops expired windows at most once per window, so memory stays bounded. */
  private sweep(now: number) {
    if (now - this.lastSweep < RATE_WINDOW_MS) return;
    this.lastSweep = now;
    for (const [k, w] of this.windows) {
      if (now - w.start >= RATE_WINDOW_MS) this.windows.delete(k);
    }
  }
}

/**
 * The client's address: the first `x-forwarded-for` hop, else the socket.
 * @param req The incoming request.
 * @returns A key identifying the client.
 */
function clientKey(req: Req): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim();
  return first || req.ip || req.socket?.remoteAddress || 'unknown';
}
