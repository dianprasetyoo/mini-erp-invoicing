import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission } from '@mini-erp/contracts';
import { describe, expect, it } from 'vitest';
import { RequirePermission } from '../decorators/require-permission.decorator.js';
import { PermissionGuard } from './permission.guard.js';

class TestController {
  @RequirePermission(Permission.INVOICE_READ)
  read(): void {}

  @RequirePermission(Permission.INVOICE_WRITE, Permission.INVOICE_STATUS_SEND)
  writeAndSend(): void {}

  open(): void {}
}

const guard = new PermissionGuard(new Reflector());

function contextFor(handler: keyof TestController, permissions?: string): ExecutionContext {
  const request = {
    header: (name: string) => (name === 'x-user-permissions' ? permissions : undefined),
  };
  return {
    getHandler: () => TestController.prototype[handler],
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('PermissionGuard', () => {
  it('lets a user with the permission through', () => {
    expect(guard.canActivate(contextFor('read', 'invoice.read,customer.read'))).toBe(true);
  });

  it('tolerates spaces around the codes', () => {
    expect(guard.canActivate(contextFor('read', 'customer.read, invoice.read'))).toBe(true);
  });

  it('rejects a user without the permission', () => {
    expect(() => guard.canActivate(contextFor('read', 'customer.read'))).toThrow(
      ForbiddenException,
    );
  });

  it('rejects when the header is missing', () => {
    expect(() => guard.canActivate(contextFor('read'))).toThrow(ForbiddenException);
  });

  it('does not match on part of a code', () => {
    expect(() => guard.canActivate(contextFor('read', 'invoice.read.all'))).toThrow(
      ForbiddenException,
    );
  });

  it('needs every listed permission and reports the missing ones', () => {
    const error = (() => {
      try {
        guard.canActivate(contextFor('writeAndSend', 'invoice.write'));
      } catch (e) {
        return e as ForbiddenException;
      }
    })();

    expect(error).toBeInstanceOf(ForbiddenException);
    expect(error?.getResponse()).toMatchObject({
      code: 'FORBIDDEN',
      details: { missing: ['invoice.status.send'] },
    });
  });

  it('lets routes without @RequirePermission() through', () => {
    expect(guard.canActivate(contextFor('open'))).toBe(true);
  });
});
