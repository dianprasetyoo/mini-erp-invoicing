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
  permissions: ['dashboard.read', 'customer.read'],
});
const auth = { authorization: `Bearer ${token}` };
const stats = { invoiceCount: 25, revenue: '100.00', recentInvoices: [] };

// two fake services whose answers each test can change
const replies: Record<string, { status: number; body: unknown; delayMs?: number }> = {};
const seen: Record<string, { url?: string; headers: IncomingHttpHeaders; at: number }> = {};

function fakeService(name: string): Server {
  return createServer((req, res) => {
    seen[name] = { url: req.url, headers: req.headers, at: Date.now() };
    const reply = replies[name] ?? { status: 500, body: {} };
    setTimeout(() => {
      res.writeHead(reply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.body));
    }, reply.delayMs ?? 0);
  });
}

const invoices = fakeService('invoices');
const customers = fakeService('customers');
let app: INestApplication;
let gateway: string;

const listen = async (server: Server) => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return `http://localhost:${(server.address() as AddressInfo).port}`;
};

beforeAll(async () => {
  vi.stubEnv('GATEWAY_SECRET', 'g'.repeat(32));
  vi.stubEnv('JWT_SECRET', JWT_SECRET);
  vi.stubEnv('AUTH_SERVICE_URL', 'http://localhost:9');
  vi.stubEnv('INVOICES_SERVICE_URL', await listen(invoices));
  vi.stubEnv('CUSTOMERS_SERVICE_URL', await listen(customers));

  const { AppModule } = await import('../app.module.js');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication({ logger: false });
  setupApp(app);
  await app.listen(0);
  gateway = `http://localhost:${(app.getHttpServer().address() as AddressInfo).port}/api/v1`;
});

afterAll(async () => {
  await app.close();
  invoices.close();
  customers.close();
  vi.unstubAllEnvs();
});

beforeEach(() => {
  replies.invoices = { status: 200, body: stats };
  replies.customers = { status: 200, body: { active: 9, archived: 1 } };
  delete seen.invoices;
  delete seen.customers;
});

describe('GET /dashboard/summary', () => {
  it('merges the invoice stats with the customer count', async () => {
    const res = await fetch(`${gateway}/dashboard/summary`, { headers: auth });

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ...stats,
      customers: { active: 9, archived: 1 },
    });
  });

  it('asks both services with who the user is', async () => {
    await fetch(`${gateway}/dashboard/summary`, { headers: auth });

    expect(seen.invoices?.url).toBe('/stats/summary');
    expect(seen.customers?.url).toBe('/customers/count');
    for (const call of [seen.invoices, seen.customers]) {
      expect(call?.headers['x-user-id']).toBe('user-1');
      expect(call?.headers['x-user-permissions']).toBe('dashboard.read,customer.read');
      expect(call?.headers['x-gateway-secret']).toBe('g'.repeat(32));
    }
  });

  it('asks them at the same time, not one after the other', async () => {
    replies.invoices = { status: 200, body: stats, delayMs: 300 };
    replies.customers = { status: 200, body: { active: 9, archived: 1 }, delayMs: 300 };

    const started = Date.now();
    await fetch(`${gateway}/dashboard/summary`, { headers: auth });

    expect(Date.now() - started).toBeLessThan(550);
    expect(Math.abs((seen.invoices?.at ?? 0) - (seen.customers?.at ?? 0))).toBeLessThan(100);
  });

  it('passes a refusal on as the service sent it', async () => {
    const refusal = {
      statusCode: 403,
      code: 'FORBIDDEN',
      message: 'You do not have permission to do this',
      details: { missing: ['customer.read'] },
    };
    replies.customers = { status: 403, body: refusal };

    const res = await fetch(`${gateway}/dashboard/summary`, { headers: auth });

    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual(refusal);
  });

  it('answers 401 without a token, and asks no service', async () => {
    const res = await fetch(`${gateway}/dashboard/summary`);

    expect(res.status).toBe(401);
    expect(seen.invoices).toBeUndefined();
    expect(seen.customers).toBeUndefined();
  });
});
