import { type ErrorCode, ErrorCode as Codes, type ErrorPayload } from '@mini-erp/contracts';

// the gateway's error body as an exception, so pages and actions can branch on `code`
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(payload: ErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = payload.statusCode;
    this.code = payload.code;
    this.details = payload.details;
  }

  // validation errors come grouped per field: { name: ['name should not be empty'] }
  get fieldErrors(): Record<string, string[]> {
    if (
      this.code !== Codes.VALIDATION_FAILED ||
      typeof this.details !== 'object' ||
      !this.details
    ) {
      return {};
    }
    return this.details as Record<string, string[]>;
  }
}

export function isErrorPayload(body: unknown): body is ErrorPayload {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as ErrorPayload).statusCode === 'number' &&
    typeof (body as ErrorPayload).code === 'string'
  );
}
