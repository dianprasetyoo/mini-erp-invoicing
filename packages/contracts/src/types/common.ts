import type { ErrorCode } from '../enums/error-code.js';

export type IsoDateTime = string;

// YYYY-MM-DD
export type IsoDate = string;

// decimals travel as strings so we never lose precision, e.g. "1250000.00"
export type Money = string;

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ErrorPayload {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export interface Actor {
  userId: string;
}
