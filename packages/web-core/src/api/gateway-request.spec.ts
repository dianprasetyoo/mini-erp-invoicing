import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error.js';
import { gatewayRequest } from './gateway-request.js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('gatewayRequest', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv('GATEWAY_URL', 'http://gateway.test/api/v1/');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const sent = () => fetchMock.mock.calls[0] as [string, RequestInit];

  it('sends the token, query and JSON body and returns the data', async () => {
    fetchMock.mockResolvedValue(json(201, { id: 'c1' }));

    const data = await gatewayRequest<{ id: string }>('/customers', {
      method: 'POST',
      query: { include: 'x', empty: '' },
      body: { name: 'PT Samudra' },
      accessToken: 'tok',
    });

    const [url, init] = sent();
    expect(data).toEqual({ id: 'c1' });
    expect(url).toBe('http://gateway.test/api/v1/customers?include=x');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"name":"PT Samudra"}');
    expect(init.headers).toMatchObject({
      authorization: 'Bearer tok',
      'content-type': 'application/json',
    });
  });

  it('sends no body or auth header when there are none', async () => {
    fetchMock.mockResolvedValue(json(200, []));

    await gatewayRequest('/auth/me');

    const [, init] = sent();
    expect(init.body).toBeUndefined();
    expect(init.headers).not.toHaveProperty('authorization');
    expect(init.headers).not.toHaveProperty('content-type');
  });

  it('returns undefined for 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(gatewayRequest('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('turns the error body into an ApiError', async () => {
    fetchMock.mockResolvedValue(
      json(400, {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: { name: ['name should not be empty'] },
      }),
    );

    const error = await gatewayRequest('/customers').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
    expect((error as ApiError).fieldErrors).toEqual({ name: ['name should not be empty'] });
  });

  it('still throws an ApiError when the error body is not ours', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));

    await expect(gatewayRequest('/customers')).rejects.toMatchObject({
      status: 502,
      code: 'INTERNAL_ERROR',
    });
  });

  it('reports 503 when the gateway cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(gatewayRequest('/customers')).rejects.toMatchObject({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('fails loudly when GATEWAY_URL is missing', async () => {
    vi.stubEnv('GATEWAY_URL', '');

    await expect(gatewayRequest('/customers')).rejects.toThrow('GATEWAY_URL is not set');
  });
});
