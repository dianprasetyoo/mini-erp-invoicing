import { Injectable } from '@nestjs/common';

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000;

// kept in memory, which is fine for one gateway instance; several would need a shared store like Redis
@Injectable()
export class LoginLimiter {
  private readonly attempts = new Map<string, { count: number; resetAt: number }>();

  // returns how many seconds to wait, or 0 when this attempt may go through
  hit(key: string, now = Date.now()): number {
    const entry = this.attempts.get(key);

    if (!entry || entry.resetAt <= now) {
      if (this.attempts.size > 10_000) this.dropExpired(now);
      this.attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
      return 0;
    }

    entry.count += 1;
    return entry.count > MAX_ATTEMPTS ? Math.ceil((entry.resetAt - now) / 1000) : 0;
  }

  private dropExpired(now: number): void {
    for (const [key, { resetAt }] of this.attempts) {
      if (resetAt <= now) this.attempts.delete(key);
    }
  }
}
