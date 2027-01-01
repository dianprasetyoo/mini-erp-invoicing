import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.validation.js';

const base = {
  GATEWAY_SECRET: 'a'.repeat(32),
  DATABASE_URL: 'postgresql://invoices_service:invoices_service@localhost:5432/mini_erp',
};

describe('validateEnv', () => {
  it('turns PORT from the .env string into a number', () => {
    expect(validateEnv({ ...base, PORT: '4003' }).PORT).toBe(4003);
  });

  it('fills in defaults', () => {
    expect(validateEnv(base)).toMatchObject({
      NODE_ENV: 'development',
      PORT: 4003,
      CUSTOMERS_SERVICE_URL: 'http://localhost:4002',
      SERVICE_TIMEOUT_MS: 5000,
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
