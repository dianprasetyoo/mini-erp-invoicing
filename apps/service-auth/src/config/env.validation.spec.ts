import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

const secret = 'a'.repeat(32);

describe('validateEnv', () => {
  it('turns PORT from the .env string into a number', () => {
    expect(validateEnv({ PORT: '4001', GATEWAY_SECRET: secret }).PORT).toBe(4001);
  });

  it('fills in defaults', () => {
    expect(validateEnv({ GATEWAY_SECRET: secret })).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4001,
    });
  });

  it('refuses a short gateway secret', () => {
    expect(() => validateEnv({ GATEWAY_SECRET: 'short' })).toThrow(/GATEWAY_SECRET/);
  });
});
