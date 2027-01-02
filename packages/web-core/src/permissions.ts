import type { Permission } from '@mini-erp/contracts';

export interface Session {
  userId: string;
  sessionId: string;
  role: string;
  permissions: Permission[];
  expiresAt: Date;
}

// UX only: hides buttons the user can't use; the services still check every request
export function can(session: Session | null, ...required: Permission[]): boolean {
  return !!session && required.every((permission) => session.permissions.includes(permission));
}
