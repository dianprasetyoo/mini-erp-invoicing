import { All, Controller, Param, Req, Res, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiExcludeController } from '@nestjs/swagger';
import { type AccessTokenPayload, ErrorCode } from '@mini-erp/contracts';
import type { Request, Response } from 'express';
import { ProxyService } from './proxy.service.js';

const PUBLIC_ROUTES = ['POST /auth/login', 'POST /auth/refresh'];

// catches everything the gateway doesn't answer itself, so it must be registered last
@ApiExcludeController()
@Controller()
export class ProxyController {
  constructor(
    private readonly jwt: JwtService,
    private readonly proxy: ProxyService,
  ) {}

  @All('*path')
  async forward(
    @Param('path') segments: string[],
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const path = `/${segments.map(encodeURIComponent).join('/')}`;
    const isPublic = PUBLIC_ROUTES.includes(`${req.method} ${path}`);
    const user = isPublic ? undefined : await this.verify(req.header('authorization'));

    const { status, body } = await this.proxy.forward(req, path, user);
    res.status(status).type('application/json').send(body);
  }

  private async verify(authorization?: string): Promise<AccessTokenPayload> {
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;

    try {
      return await this.jwt.verifyAsync<AccessTokenPayload>(token ?? '');
    } catch (error) {
      const expired = error instanceof Error && error.name === 'TokenExpiredError';
      throw new UnauthorizedException({
        code: ErrorCode.UNAUTHORIZED,
        // the web middleware refreshes the token when it sees this message
        message: expired ? 'Access token expired' : 'Missing or invalid access token',
      });
    }
  }
}
