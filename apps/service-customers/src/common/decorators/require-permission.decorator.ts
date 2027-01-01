import { SetMetadata } from '@nestjs/common';
import type { Permission } from '@mini-erp/contracts';

export const REQUIRED_PERMISSIONS = 'requiredPermissions';

export const RequirePermission = (...permissions: Permission[]) =>
  SetMetadata(REQUIRED_PERMISSIONS, permissions);
