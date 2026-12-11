import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import type { PaginationMeta } from '@drivex/shared';
import { map, Observable } from 'rxjs';
import { PaginatedResult } from '../http/paginated';

/** Recursively convert `bigint` values so JSON stays integer-safe (`api-spec` §9.6). */
export function serializeBigInts<T>(value: T): T {
  if (typeof value === 'bigint') {
    return Number(value) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => serializeBigInts(item)) as T;
  }

  if (value instanceof Date || value instanceof StreamableFile) {
    return value;
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        serializeBigInts(item),
      ]),
    ) as T;
  }

  return value;
}

export interface EnvelopeResponse {
  success: true;
  data: unknown;
  meta?: PaginationMeta;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, EnvelopeResponse> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<EnvelopeResponse> {
    return next.handle().pipe(
      map((payload) => {
        if (payload instanceof PaginatedResult) {
          return {
            success: true as const,
            data: serializeBigInts(payload.data),
            meta: payload.meta,
          };
        }

        return {
          success: true as const,
          data: serializeBigInts(payload),
        };
      }),
    );
  }
}
