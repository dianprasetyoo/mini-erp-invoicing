import { ErrorCode } from '@mini-erp/contracts';
import { ApiError } from './api-error.js';

// for a zone's route handlers: the gateway's answer as JSON, its errors with their own status and shape
export async function routeJson(load: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await load());
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json(
        {
          statusCode: error.status,
          code: error.code,
          message: error.message,
          details: error.details,
        },
        { status: error.status },
      );
    }
    console.error(error);
    return Response.json(
      { statusCode: 500, code: ErrorCode.INTERNAL_ERROR, message: 'Something went wrong.' },
      { status: 500 },
    );
  }
}
