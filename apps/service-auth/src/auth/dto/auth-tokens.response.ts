import { ApiProperty } from '@nestjs/swagger';
import type { AuthTokens } from '@mini-erp/contracts';

export class AuthTokensResponse implements AuthTokens {
  @ApiProperty({ description: 'JWT, send it as "Authorization: Bearer <token>"' })
  accessToken!: string;

  @ApiProperty({ example: 900 })
  accessTokenExpiresInSec!: number;

  @ApiProperty({ description: 'Opaque token, only used to call POST /auth/refresh' })
  refreshToken!: string;

  @ApiProperty({ example: 604800 })
  refreshTokenExpiresInSec!: number;
}
