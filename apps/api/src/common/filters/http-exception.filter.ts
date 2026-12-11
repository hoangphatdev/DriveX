import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type { DriveXRequest } from '../types/request';

interface NormalizedError {
  code: string;
  message: string;
  details: unknown[];
}

interface MulterLikeError {
  name?: string;
  code?: string;
  message?: string;
}

function isMulterError(exception: unknown): exception is MulterLikeError {
  return (
    typeof exception === 'object' &&
    exception !== null &&
    (exception as MulterLikeError).name === 'MulterError'
  );
}

function multerStatus(exception: MulterLikeError): number {
  if (
    exception.code === 'LIMIT_FILE_SIZE' ||
    exception.code === 'LIMIT_FILE_COUNT' ||
    exception.code === 'LIMIT_UNEXPECTED_FILE'
  ) {
    return HttpStatus.UNPROCESSABLE_ENTITY;
  }

  return HttpStatus.BAD_REQUEST;
}

function normalizeMulterError(exception: MulterLikeError): NormalizedError {
  if (exception.code === 'LIMIT_FILE_SIZE') {
    return {
      code: 'FILE_TOO_LARGE',
      message: 'Each image must be 5 MB or smaller.',
      details: [],
    };
  }

  if (exception.code === 'LIMIT_FILE_COUNT' || exception.code === 'LIMIT_UNEXPECTED_FILE') {
    return {
      code: 'TOO_MANY_FILES',
      message: 'You can upload at most 15 images per request.',
      details: [],
    };
  }

  return {
    code: 'VALIDATION_ERROR',
    message: 'The uploaded file could not be processed.',
    details: [],
  };
}

const STATUS_CODE_MAP: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHENTICATED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN_ROLE',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'VALIDATION_ERROR',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_ERROR',
};

function isTooManyFiles(exception: HttpException): boolean {
  const response = exception.getResponse();
  const message =
    typeof response === 'string'
      ? response
      : (response as { message?: unknown } | null)?.message;

  return typeof message === 'string' && /too many files/i.test(message);
}

function resolveStatus(exception: unknown): number {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();

    if (status === HttpStatus.PAYLOAD_TOO_LARGE) {
      return HttpStatus.UNPROCESSABLE_ENTITY;
    }

    if (status === HttpStatus.BAD_REQUEST && isTooManyFiles(exception)) {
      return HttpStatus.UNPROCESSABLE_ENTITY;
    }

    return status;
  }

  if (isMulterError(exception)) {
    return multerStatus(exception);
  }

  return HttpStatus.INTERNAL_SERVER_ERROR;
}

function normalize(exception: unknown): NormalizedError {
  if (isMulterError(exception)) {
    return normalizeMulterError(exception);
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();

    if (status === HttpStatus.PAYLOAD_TOO_LARGE) {
      return {
        code: 'FILE_TOO_LARGE',
        message: 'Each image must be 5 MB or smaller.',
        details: [],
      };
    }

    if (status === HttpStatus.BAD_REQUEST && isTooManyFiles(exception)) {
      return {
        code: 'TOO_MANY_FILES',
        message: 'You can upload at most 15 images per request.',
        details: [],
      };
    }

    const response = exception.getResponse();

    if (typeof response === 'string') {
      return { code: STATUS_CODE_MAP[status] ?? 'ERROR', message: response, details: [] };
    }

    const body = response as Record<string, unknown>;
    const rawMessage = body.message;
    const details = Array.isArray(rawMessage) ? rawMessage : [];
    const message = Array.isArray(rawMessage)
      ? 'Request validation failed.'
      : typeof rawMessage === 'string'
        ? rawMessage
        : exception.message;

    return {
      code: typeof body.code === 'string' ? body.code : (STATUS_CODE_MAP[status] ?? 'ERROR'),
      message,
      details,
    };
  }

  return {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred.',
    details: [],
  };
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<DriveXRequest>();

    const status = resolveStatus(exception);
    const error = normalize(exception);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl} → ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
        requestId: request.requestId ?? 'unknown',
      },
    });
  }
}
