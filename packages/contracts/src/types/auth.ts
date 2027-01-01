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

// a refresh that lost a race with a parallel one only gets a new access token,
// the browser keeps the refresh token the winning request already stored
export type RefreshedTokens = Omit<AuthTokens, 'refreshToken' | 'refreshTokenExpiresInSec'> &
  Partial<Pick<AuthTokens, 'refreshToken' | 'refreshTokenExpiresInSec'>>;

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
  permissions: Permission[];
}
