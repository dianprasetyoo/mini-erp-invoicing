import { ConflictException, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@mini-erp/contracts';
import { describe, expect, it } from 'vitest';
import { toErrorPayload } from './http-exception.filter.js';

describe('toErrorPayload', () => {
  it('keeps the code and details the service threw', () => {
    const error = new ConflictException({
      code: ErrorCode.INVALID_STATUS_TRANSITION,
      message: 'Cannot go from PAID to SENT',
      details: { from: 'PAID', to: 'SENT' },
    });

    expect(toErrorPayload(error)).toEqual({
      statusCode: 409,
      code: ErrorCode.INVALID_STATUS_TRANSITION,
      message: 'Cannot go from PAID to SENT',
      details: { from: 'PAID', to: 'SENT' },
    });
  });

  it('falls back to a code based on the status', () => {
    expect(toErrorPayload(new NotFoundException('Customer not found'))).toEqual({
      statusCode: 404,
      code: ErrorCode.NOT_FOUND,
      message: 'Customer not found',
    });
  });

  it('hides unexpected errors behind a 500', () => {
    expect(toErrorPayload(new Error('db password is wrong'))).toEqual({
      statusCode: 500,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Something went wrong',
    });
  });
});
