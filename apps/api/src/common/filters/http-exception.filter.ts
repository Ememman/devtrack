import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorResponse } from '@devtrack/shared-types';
import type { Response } from 'express';
import type { RequestWithId } from '../interceptors/request-logging.interceptor';
import { captureExceptionToSentry } from '../observability/sentry.util';

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'An unexpected error occurred';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        error = exception.name;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resObj = exceptionResponse as Record<string, unknown>;
        message = (resObj.message as string | string[]) ?? exception.message;
        error = (resObj.error as string) ?? exception.name;
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled error [${request.requestId ?? 'no-req-id'}] on ${request.method} ${request.url}`,
        exception.stack,
      );
      void captureExceptionToSentry(exception, {
        requestId: request.requestId,
        method: request.method,
        path: request.url.split('?')[0],
        statusCode,
      });
    }

    const body: ApiErrorResponse = {
      success: false,
      statusCode,
      error,
      message,
      path: request.url.split('?')[0],
      requestId: request.requestId,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(body);
  }
}
