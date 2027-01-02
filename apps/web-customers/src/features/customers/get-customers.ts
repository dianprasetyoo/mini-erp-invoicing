import 'server-only';
import type { Customer, Paginated } from '@mini-erp/contracts';
import { api } from '@mini-erp/web-core/api';
import { type CustomerListParams, gatewayQuery } from './list-params';

export function getCustomers(params: CustomerListParams): Promise<Paginated<Customer>> {
  return api.get<Paginated<Customer>>(`/customers${gatewayQuery(params)}`);
}
