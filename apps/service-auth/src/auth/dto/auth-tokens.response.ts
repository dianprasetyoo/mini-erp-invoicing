import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { AuthTokens, RefreshedTokens } from '@mini-erp/contracts';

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

export class RefreshedTokensResponse implements RefreshedTokens {
  @ApiProperty({ description: 'JWT, send it as "Authorization: Bearer <token>"' })
  accessToken!: string;

  @ApiProperty({ example: 900 })
  accessTokenExpiresInSec!: number;

  @ApiPropertyOptional({
    description: 'Token for the next refresh. Missing when a parallel refresh already rotated it',
  })
  refreshToken?: string;

  @ApiPropertyOptional({ example: 604800 })
  refreshTokenExpiresInSec?: number;
}
