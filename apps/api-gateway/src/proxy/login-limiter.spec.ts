import { describe, expect, it } from 'vitest';
import { LoginLimiter } from './login-limiter.js';

describe('LoginLimiter', () => {
  it('allows five attempts a minute, then asks to wait', () => {
    const limiter = new LoginLimiter();
    const attempts = Array.from({ length: 6 }, (_, i) => limiter.hit('ip|a@b.c', 1000 + i));

    expect(attempts.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
    expect(attempts[5]).toBe(60);
  });

  it('counts each key on its own', () => {
    const limiter = new LoginLimiter();
    for (let i = 0; i < 6; i++) limiter.hit('ip|a@b.c', 1000);

    expect(limiter.hit('ip|other@b.c', 1000)).toBe(0);
  });

  it('starts over once the minute has passed', () => {
    const limiter = new LoginLimiter();
    for (let i = 0; i < 6; i++) limiter.hit('ip|a@b.c', 1000);

    expect(limiter.hit('ip|a@b.c', 1000 + 60_000)).toBe(0);
  });
});
