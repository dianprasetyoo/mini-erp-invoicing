import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupApp } from '../app.setup.js';

const JWT_SECRET = 'j'.repeat(32);
const token = new JwtService({ secret: JWT_SECRET }).sign({
  sub: 'user-1',
  sid: 'session-1',
  role: 'STAFF',
  permissions: ['invoice.read', 'invoice.write'],
});
const auth = { authorization: `Bearer ${token}` };

let service: Server;
let app: INestApplication;
let gateway: string;
let received: { url?: string; headers: IncomingHttpHeaders; body: string } | undefined;

beforeAll(async () => {
  // a fake service that records what the gateway sent and answers 201
  service = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk: Buffer) => (body += chunk.toString()));
    req.on('end', () => {
      res.setHeader('content-type', 'application/json');
      if (req.url === '/health') return void res.end('{"status":"ok"}');
      if (req.url === '/docs-json') {
        return void res.end(
          JSON.stringify({
            openapi: '3.0.0',
            info: { title: 'Invoices service', version: '1.0' },
            paths: { '/invoices': {} },
            components: { securitySchemes: { 'gateway-secret': { type: 'apiKey' } } },
          }),
        );
      }
      received = { url: req.url, headers: req.headers, body };
      res.writeHead(201);
      res.end('{"id":"inv-1"}');
    });
  });
  await new Promise<void>((resolve) => service.listen(0, resolve));
  const serviceUrl = `http://localhost:${(service.address() as AddressInfo).port}`;

  vi.stubEnv('GATEWAY_SECRET', 'g'.repeat(32));
  vi.stubEnv('JWT_SECRET', JWT_SECRET);
  vi.stubEnv('AUTH_SERVICE_URL', serviceUrl);
  vi.stubEnv('INVOICES_SERVICE_URL', serviceUrl);
  // nothing listens on port 9, so customers looks down
  vi.stubEnv('CUSTOMERS_SERVICE_URL', 'http://localhost:9');

  // ConfigModule reads the env when app.module is first imported, so it has to come after the stubs
  const { AppModule } = await import('../app.module.js');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication({ logger: false });
  setupApp(app);
  await app.listen(0);
  gateway = `http://localhost:${(app.getHttpServer().address() as AddressInfo).port}/api/v1`;
});

afterAll(async () => {
  await app.close();
  service.close();
  vi.unstubAllEnvs();
});

beforeEach(() => {
  received = undefined;
});

describe('gateway', () => {
  it('forwards the request with who the user is', async () => {
    const res = await fetch(`${gateway}/invoices?page=2`, {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json', 'x-user-id': 'someone-else' },
      body: JSON.stringify({ customerId: 'c-1' }),
    });

    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toEqual({ id: 'inv-1' });
    expect(received?.url).toBe('/invoices?page=2');
    expect(JSON.parse(received?.body ?? '')).toEqual({ customerId: 'c-1' });
    expect(received?.headers['x-user-id']).toBe('user-1');
    expect(received?.headers['x-user-permissions']).toBe('invoice.read,invoice.write');
    expect(received?.headers['x-gateway-secret']).toBe('g'.repeat(32));
  });

  it('lets login through without a token', async () => {
    const res = await fetch(`${gateway}/auth/login`, { method: 'POST' });

    expect(res.status).toBe(201);
    expect(received?.headers['x-user-id']).toBeUndefined();
  });

  it('answers 401 without a token, and never calls the service', async () => {
    const res = await fetch(`${gateway}/invoices`);

    expect(res.status).toBe(401);
    expect(received).toBeUndefined();
  });

  it('answers 404 for an unknown service', async () => {
    const res = await fetch(`${gateway}/payments`, { headers: auth });

    expect(res.status).toBe(404);
  });

  it('answers 503 when the service is down', async () => {
    const res = await fetch(`${gateway}/customers`, { headers: auth });

    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
  });

  it('serves a service spec that points Swagger at the gateway with a bearer token', async () => {
    const res = await fetch(`${gateway.replace('/v1', '')}/specs/invoices`);
    const spec = (await res.json()) as Record<string, unknown>;

    expect(spec).toMatchObject({
      servers: [{ url: '/api/v1' }],
      paths: { '/invoices': {} },
      components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
    });
    expect(JSON.stringify(spec)).not.toContain('gateway-secret');
  });

  it('reports which services are down in the health check', async () => {
    const res = await fetch(`${gateway}/health`);

    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toEqual({
      status: 'degraded',
      services: { gateway: 'up', auth: 'up', customers: 'down', invoices: 'up' },
    });
  });

  it('blocks the sixth login attempt in a minute for the same email', async () => {
    const attempt = () =>
      fetch(`${gateway}/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'Guess@Example.com', password: 'wrong' }),
      });

    for (let i = 0; i < 5; i++) expect((await attempt()).status).toBe(201);
    const blocked = await attempt();

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('60');
    await expect(blocked.json()).resolves.toMatchObject({ code: 'TOO_MANY_REQUESTS' });
  });
});
