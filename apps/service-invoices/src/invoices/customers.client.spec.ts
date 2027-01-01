import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ErrorCode } from '@mini-erp/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.validation.js';
import { CustomersClient } from './customers.client.js';

const env: Record<string, unknown> = {
  CUSTOMERS_SERVICE_URL: 'http://customers.test',
  GATEWAY_SECRET: 's'.repeat(32),
  SERVICE_TIMEOUT_MS: 50,
};
const client = new CustomersClient({
  get: (key: string) => env[key],
} as unknown as ConfigService<Env, true>);
const caller = { userId: 'u1', permissions: ['invoice.write', 'customer.read'] };
const customerId = '01940000-0000-7000-8001-000000000001';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const customer = (archivedAt: string | null = null) => ({
  id: customerId,
  customerCode: 'CUST-00001',
  name: 'PT Samudra Logistik',
  email: null,
  phone: null,
  address: null,
  archivedAt,
  createdAt: '2027-01-01T00:00:00.000Z',
  updatedAt: '2027-01-01T00:00:00.000Z',
});

function codeOf(error: unknown): unknown {
  return (error as { getResponse(): { code: unknown } }).getResponse().code;
}

describe('CustomersClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the id and name of an active customer', async () => {
    fetchMock.mockResolvedValue(json(200, customer()));

    await expect(client.getActiveCustomer(customerId, caller)).resolves.toEqual({
      id: customerId,
      name: 'PT Samudra Logistik',
    });
  });

  it('sends the gateway secret and the caller along', async () => {
    fetchMock.mockResolvedValue(json(200, customer()));

    await client.getActiveCustomer(customerId, caller);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://customers.test/customers/${customerId}`);
    expect(init.headers).toEqual({
      'x-gateway-secret': 's'.repeat(32),
      'x-user-id': 'u1',
      'x-user-permissions': 'invoice.write,customer.read',
    });
  });

  it('escapes the id so it cannot change the path', async () => {
    fetchMock.mockResolvedValue(json(404, {}));

    await client.getActiveCustomer('../health', caller).catch(() => undefined);

    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://customers.test/customers/..%2Fhealth');
  });

  it('rejects an archived customer', async () => {
    fetchMock.mockResolvedValue(json(200, customer('2027-01-01T00:00:00.000Z')));

    const error = await client.getActiveCustomer(customerId, caller).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect(codeOf(error)).toBe(ErrorCode.CUSTOMER_ARCHIVED);
  });

  it.each([404, 400])('treats %i as an unknown customer', async (status) => {
    fetchMock.mockResolvedValue(json(status, {}));

    const error = await client.getActiveCustomer(customerId, caller).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: { customerId: ['customer does not exist'] },
    });
  });

  it('passes on a missing customer.read permission', async () => {
    fetchMock.mockResolvedValue(json(403, {}));

    await expect(client.getActiveCustomer(customerId, caller)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it.each([
    ['the service errors', () => Promise.resolve(json(500, {}))],
    ['the service is down', () => Promise.reject(new TypeError('fetch failed'))],
  ])('answers 503 when %s', async (_case, reply) => {
    fetchMock.mockImplementation(reply);

    const error = await client.getActiveCustomer(customerId, caller).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect(codeOf(error)).toBe(ErrorCode.SERVICE_UNAVAILABLE);
  });

  it('gives up after the timeout', async () => {
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );

    await expect(client.getActiveCustomer(customerId, caller)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
