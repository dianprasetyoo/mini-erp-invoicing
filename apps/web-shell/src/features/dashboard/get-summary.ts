import 'server-only';
import type { DashboardSummary } from '@mini-erp/contracts';
import { api } from '@mini-erp/web-core/api';

export function getDashboardSummary(): Promise<DashboardSummary> {
  return api.get<DashboardSummary>('/dashboard/summary');
}
