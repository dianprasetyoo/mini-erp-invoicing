import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type AccessTokenPayload, ErrorCode, GatewayHeader } from '@mini-erp/contracts';
import type { Request } from 'express';
import type { Env } from '../config/env.validation.js';

@Injectable()
export class ProxyService {
  // the first part of the path picks the service: /customers/123 goes to service-customers
  readonly services: Readonly<Record<string, string>>;

  constructor(private readonly config: ConfigService<Env, true>) {
    this.services = {
      auth: config.get('AUTH_SERVICE_URL', { infer: true }),
      customers: config.get('CUSTOMERS_SERVICE_URL', { infer: true }),
      invoices: config.get('INVOICES_SERVICE_URL', { infer: true }),
    };
  }

  forward(
    req: Request,
    path: string,
    user?: AccessTokenPayload,
  ): Promise<{ status: number; body: string }> {
    const query = req.originalUrl.split('?')[1];
    return this.request(path.split('/')[1] ?? '', path, {
      method: req.method,
      user,
      body: req.body as unknown,
      query,
    });
  }

  async request(
    service: string,
    path: string,
    options: { method?: string; user?: AccessTokenPayload; body?: unknown; query?: string } = {},
  ): Promise<{ status: number; body: string }> {
    const baseUrl = this.services[service];
    const method = options.method ?? 'GET';

    if (!baseUrl) {
      throw new NotFoundException({
        code: ErrorCode.NOT_FOUND,
        message: `Cannot ${method} ${path}`,
      });
    }

    const url = `${baseUrl}${path}${options.query ? `?${options.query}` : ''}`;

    // built from scratch, so identity headers sent by the browser are never passed on
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      [GatewayHeader.SECRET]: this.config.get('GATEWAY_SECRET', { infer: true }),
    };
    if (options.user) {
      headers[GatewayHeader.USER_ID] = options.user.sub;
      headers[GatewayHeader.USER_PERMISSIONS] = options.user.permissions.join(',');
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(this.config.get('SERVICE_TIMEOUT_MS', { infer: true })),
      });
      return { status: response.status, body: await response.text() };
    } catch {
      throw new ServiceUnavailableException({
        code: ErrorCode.SERVICE_UNAVAILABLE,
        message: `The ${service} service is not available right now`,
      });
    }
  }
}
