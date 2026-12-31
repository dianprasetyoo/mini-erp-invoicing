import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  it('turns PORT from the .env string into a number', () => {
    expect(validateEnv({ PORT: '4000' }).PORT).toBe(4000);
  });

  it('splits CORS_ORIGINS on commas', () => {
    expect(
      validateEnv({ CORS_ORIGINS: 'http://localhost:3000, http://localhost:3001' }).CORS_ORIGINS,
    ).toEqual(['http://localhost:3000', 'http://localhost:3001']);
  });

  it('fills in defaults', () => {
    expect(validateEnv({})).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4000,
      CORS_ORIGINS: ['http://localhost:3000'],
    });
  });

  it('refuses an origin that is not a url', () => {
    expect(() => validateEnv({ CORS_ORIGINS: 'not a url' })).toThrow(/CORS_ORIGINS/);
  });
});
