import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

const base = {
  GATEWAY_SECRET: 'a'.repeat(32),
  DATABASE_URL: 'postgresql://auth_service:auth_service@localhost:5432/mini_erp',
  JWT_SECRET: 'b'.repeat(32),
};

describe('validateEnv', () => {
  it('turns PORT from the .env string into a number', () => {
    expect(validateEnv({ ...base, PORT: '4001' }).PORT).toBe(4001);
  });

  it('fills in defaults', () => {
    expect(validateEnv(base)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4001,
      ACCESS_TOKEN_TTL_SEC: 900,
      REFRESH_TOKEN_TTL_SEC: 604800,
    });
  });

  it('refuses a short gateway secret', () => {
    expect(() => validateEnv({ ...base, GATEWAY_SECRET: 'short' })).toThrow(/GATEWAY_SECRET/);
  });

  it('needs a postgres DATABASE_URL', () => {
    expect(() => validateEnv({ ...base, DATABASE_URL: 'mysql://localhost/db' })).toThrow(
      /DATABASE_URL/,
    );
  });
});
