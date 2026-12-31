import type { Permission } from '../enums/permission.js';

export interface AccessTokenPayload {
  sub: string;
  // user_sessions.id
  sid: string;
  role: string;
  permissions: Permission[];
}

export interface AuthTokens {
  accessToken: string;
  accessTokenExpiresInSec: number;
  refreshToken: string;
  refreshTokenExpiresInSec: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
  permissions: Permission[];
}
