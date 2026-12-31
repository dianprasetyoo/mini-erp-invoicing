import { createParamDecorator, type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ErrorCode, GatewayHeader } from '@mini-erp/contracts';
import type { Request } from 'express';

export function readUserId(request: Request): string {
  const userId = request.header(GatewayHeader.USER_ID);

  if (!userId) {
    throw new UnauthorizedException({
      code: ErrorCode.UNAUTHORIZED,
      message: 'Missing authenticated user',
    });
  }

  return userId;
}

// only set by the gateway after it verified the JWT, so it's safe to trust here
export const UserId = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  readUserId(context.switchToHttp().getRequest<Request>()),
);
