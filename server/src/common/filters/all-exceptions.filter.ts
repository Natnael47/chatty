import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

interface ErrorResponse {
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string;
  error: string;
  correlationId?: string;
  stack?: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string;
    let error: string;
    let stack: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      message =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : (((exceptionResponse as Record<string, unknown>)[
              'message'
            ] as string) ?? exception.message);
      error = exception.name;
    } else if (exception instanceof Error) {
      status = Number(HttpStatus.INTERNAL_SERVER_ERROR);
      message = exception.message;
      error = exception.name;
      stack = exception.stack;
    } else {
      status = Number(HttpStatus.INTERNAL_SERVER_ERROR);
      message = 'Internal server error';
      error = 'UnknownError';
    }

    const errorResponse: ErrorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      error,
      correlationId:
        (request.headers['x-correlation-id'] as string) ?? undefined,
    };

    // Fix: Use Number() for comparison
    if (status === Number(HttpStatus.INTERNAL_SERVER_ERROR)) {
      this.logger.error(
        `❌ Unhandled Exception: ${request.method} ${request.url} - ${message}`,
        stack,
      );
      if (process.env['NODE_ENV'] === 'development') {
        errorResponse.stack = stack;
      }
    }

    response.status(status).json(errorResponse);
  }
}
