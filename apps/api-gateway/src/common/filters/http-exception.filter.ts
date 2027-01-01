import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ErrorCode, type ErrorPayload } from '@mini-erp/contracts';
import type { Response } from 'express';

const codeByStatus: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.TOO_MANY_REQUESTS,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
};

export function toErrorPayload(exception: unknown): ErrorPayload {
  if (!(exception instanceof HttpException)) {
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Something went wrong',
    };
  }

  const statusCode = exception.getStatus();
  const body = exception.getResponse();
  const fields: { code?: ErrorCode; message?: unknown; details?: unknown } =
    typeof body === 'object' && body !== null ? body : { message: body };

  return {
    statusCode,
    code: fields.code ?? codeByStatus[statusCode] ?? ErrorCode.INTERNAL_ERROR,
    message: typeof fields.message === 'string' ? fields.message : exception.message,
    ...(fields.details === undefined ? {} : { details: fields.details }),
  };
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const payload = toErrorPayload(exception);

    if (payload.statusCode >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    host.switchToHttp().getResponse<Response>().status(payload.statusCode).json(payload);
  }
}
