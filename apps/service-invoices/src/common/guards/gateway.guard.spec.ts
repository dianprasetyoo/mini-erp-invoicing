import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../config/env.validation.js';
import { GatewayGuard } from './gateway.guard.js';

const secret = 'a'.repeat(32);
const guard = new GatewayGuard({ get: () => secret } as unknown as ConfigService<Env, true>);

function contextWithHeader(value?: string): ExecutionContext {
  const request = { header: (name: string) => (name === 'x-gateway-secret' ? value : undefined) };
  return { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
}

describe('GatewayGuard', () => {
  it('lets requests with the right secret through', () => {
    expect(guard.canActivate(contextWithHeader(secret))).toBe(true);
  });

  it('rejects requests without the secret', () => {
    expect(() => guard.canActivate(contextWithHeader())).toThrow(UnauthorizedException);
  });

  it('rejects a wrong secret of the same length', () => {
    expect(() => guard.canActivate(contextWithHeader('b'.repeat(32)))).toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a wrong secret of a different length', () => {
    expect(() => guard.canActivate(contextWithHeader('short'))).toThrow(UnauthorizedException);
  });
});
