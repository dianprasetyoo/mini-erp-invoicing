import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Customer, ErrorCode, GatewayHeader } from '@mini-erp/contracts';
import type { Env } from '../config/env.validation.js';

export interface Caller {
  userId: string;
  permissions: readonly string[];
}

export interface CustomerSnapshot {
  id: string;
  name: string;
}

@Injectable()
export class CustomersClient {
  private readonly baseUrl: string;
  private readonly secret: string;
  private readonly timeoutMs: number;

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = config.get('CUSTOMERS_SERVICE_URL', { infer: true });
    this.secret = config.get('GATEWAY_SECRET', { infer: true });
    this.timeoutMs = config.get('SERVICE_TIMEOUT_MS', { infer: true });
  }

  // invoices only point at customers by id, so check it exists and copy the name while we're at it
  async getActiveCustomer(id: string, caller: Caller): Promise<CustomerSnapshot> {
    const response = await fetch(`${this.baseUrl}/customers/${encodeURIComponent(id)}`, {
      // the caller's identity goes along, so service-customers checks its own permission
      headers: {
        [GatewayHeader.SECRET]: this.secret,
        [GatewayHeader.USER_ID]: caller.userId,
        [GatewayHeader.USER_PERMISSIONS]: caller.permissions.join(','),
      },
      signal: AbortSignal.timeout(this.timeoutMs),
    }).catch(() => undefined);

    if (response?.ok) {
      const customer = (await response.json()) as Customer;
      if (customer.archivedAt) {
        throw new ConflictException({
          code: ErrorCode.CUSTOMER_ARCHIVED,
          message: 'This customer is archived, pick an active one',
          details: { customerId: ['customer is archived'] },
        });
      }
      return { id: customer.id, name: customer.name };
    }

    // 400 means service-customers didn't like the id, which is the same as not found for us
    if (response?.status === 404 || response?.status === 400) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_FAILED,
        message: 'Validation failed',
        details: { customerId: ['customer does not exist'] },
      });
    }

    if (response?.status === 403) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'You need customer.read to put a customer on an invoice',
        details: { missing: ['customer.read'] },
      });
    }

    throw new ServiceUnavailableException({
      code: ErrorCode.SERVICE_UNAVAILABLE,
      message: 'The customers service is not available right now',
    });
  }
}
