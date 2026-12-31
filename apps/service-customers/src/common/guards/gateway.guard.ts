import { timingSafeEqual } from 'node:crypto';
import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ErrorCode, GatewayHeader } from '@mini-erp/contracts';
import type { Request } from 'express';
import type { Env } from '../../config/env.validation.js';

@Injectable()
export class GatewayGuard implements CanActivate {
  private readonly secret: Buffer;

  constructor(config: ConfigService<Env, true>) {
    this.secret = Buffer.from(config.get('GATEWAY_SECRET', { infer: true }));
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.header(GatewayHeader.SECRET);

    if (!header || !this.matches(header)) {
      throw new UnauthorizedException({
        code: ErrorCode.UNAUTHORIZED,
        message: 'Requests must come through the API gateway',
      });
    }

    return true;
  }

  private matches(value: string): boolean {
    const given = Buffer.from(value);
    // timingSafeEqual throws on different lengths, and a plain === leaks timing
    return given.length === this.secret.length && timingSafeEqual(given, this.secret);
  }
}
