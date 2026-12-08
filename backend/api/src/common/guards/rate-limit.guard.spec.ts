import { HttpException, type ExecutionContext } from '@nestjs/common';
import {
  RATE_LIMIT,
  RATE_WINDOW_MS,
  RateLimitGuard,
} from './rate-limit.guard.js';

function ctx(ip: string, headers: Record<string, string> = {}) {
  const set = new Map<string, string | number>();
  const context = {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => ({ ip, headers }),
      getResponse: () => ({
        setHeader: (k: string, v: string | number) => set.set(k, v),
      }),
    }),
  } as unknown as ExecutionContext;
  return { context, set };
}

describe('RateLimitGuard', () => {
  afterEach(() => vi.useRealTimers());

  it('allows up to the limit, then answers 429 with Retry-After', () => {
    const guard = new RateLimitGuard();
    for (let i = 0; i < RATE_LIMIT; i++)
      expect(guard.canActivate(ctx('1.1.1.1').context)).toBe(true);
    const over = ctx('1.1.1.1');
    expect(() => guard.canActivate(over.context)).toThrow(HttpException);
    expect(over.set.get('Retry-After')).toBeGreaterThan(0);
    expect(over.set.get('X-RateLimit-Remaining')).toBe(0);
  });

  it('counts clients separately, by the first x-forwarded-for hop', () => {
    const guard = new RateLimitGuard();
    for (let i = 0; i < RATE_LIMIT; i++)
      guard.canActivate(
        ctx('10.0.0.1', { 'x-forwarded-for': '2.2.2.2, 10.0.0.1' }).context,
      );
    expect(() =>
      guard.canActivate(
        ctx('10.0.0.1', { 'x-forwarded-for': '2.2.2.2' }).context,
      ),
    ).toThrow(HttpException);
    expect(
      guard.canActivate(
        ctx('10.0.0.1', { 'x-forwarded-for': '3.3.3.3' }).context,
      ),
    ).toBe(true);
  });

  it('starts a new window after the old one ends', () => {
    vi.useFakeTimers();
    const guard = new RateLimitGuard();
    for (let i = 0; i < RATE_LIMIT; i++)
      guard.canActivate(ctx('4.4.4.4').context);
    vi.advanceTimersByTime(RATE_WINDOW_MS);
    expect(guard.canActivate(ctx('4.4.4.4').context)).toBe(true);
  });
});
