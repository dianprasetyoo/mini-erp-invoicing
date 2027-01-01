import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, type Permission } from '@mini-erp/contracts';
import type { Request } from 'express';
import { REQUIRED_PERMISSIONS } from '../decorators/require-permission.decorator.js';
import { readUserPermissions } from '../decorators/user-permissions.decorator.js';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[] | undefined>(
      REQUIRED_PERMISSIONS,
      [context.getHandler(), context.getClass()],
    );
    // routes without @RequirePermission() (like /health) only need the gateway secret
    if (!required?.length) return true;

    const granted = new Set(readUserPermissions(context.switchToHttp().getRequest<Request>()));
    const missing = required.filter((permission) => !granted.has(permission));

    if (missing.length) {
      throw new ForbiddenException({
        code: ErrorCode.FORBIDDEN,
        message: 'You do not have permission to do this',
        details: { missing },
      });
    }

    return true;
  }
}
