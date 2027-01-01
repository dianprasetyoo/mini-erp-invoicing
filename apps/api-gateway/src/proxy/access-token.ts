import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { type AccessTokenPayload, ErrorCode } from '@mini-erp/contracts';

@Injectable()
export class AccessTokenVerifier {
  constructor(private readonly jwt: JwtService) {}

  async verify(authorization?: string): Promise<AccessTokenPayload> {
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
