import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

const secrets = { GATEWAY_SECRET: 'a'.repeat(32), JWT_SECRET: 'b'.repeat(32) };

describe('validateEnv', () => {
  it('turns PORT from the .env string into a number', () => {
    expect(validateEnv({ ...secrets, PORT: '4000' }).PORT).toBe(4000);
  });

  it('splits CORS_ORIGINS on commas', () => {
    expect(
      validateEnv({ ...secrets, CORS_ORIGINS: 'http://localhost:3000, http://localhost:3001' })
        .CORS_ORIGINS,
    ).toEqual(['http://localhost:3000', 'http://localhost:3001']);
  });

  it('fills in defaults', () => {
    expect(validateEnv(secrets)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      CORS_ORIGINS: ['http://localhost:3000'],
      AUTH_SERVICE_URL: 'http://localhost:4001',
      SERVICE_TIMEOUT_MS: 5000,
    });
  });

  it('refuses an origin that is not a url', () => {
    expect(() => validateEnv({ ...secrets, CORS_ORIGINS: 'not a url' })).toThrow(/CORS_ORIGINS/);
  });

  it('needs both secrets', () => {
    expect(() => validateEnv({})).toThrow(/GATEWAY_SECRET[\s\S]*JWT_SECRET/);
  });
});
