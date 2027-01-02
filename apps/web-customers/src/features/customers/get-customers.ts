import 'server-only';
import type { Customer, Paginated } from '@mini-erp/contracts';
import { api } from '@mini-erp/web-core/api';
import { apiQuery, type CustomerListParams } from './list-params';

export function getCustomers(params: CustomerListParams): Promise<Paginated<Customer>> {
  return api.get<Paginated<Customer>>(`/customers${apiQuery(params)}`);
}
