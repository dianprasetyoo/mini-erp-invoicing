import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { GatewayHeader } from '@mini-erp/contracts';
import type { Request } from 'express';

export function readUserPermissions(request: Request): string[] {
  return (request.header(GatewayHeader.USER_PERMISSIONS) ?? '')
    .split(',')
    .map((permission) => permission.trim())
    .filter(Boolean);
}

// set by the gateway from the verified JWT, like x-user-id
export const UserPermissions = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  readUserPermissions(context.switchToHttp().getRequest<Request>()),
);
