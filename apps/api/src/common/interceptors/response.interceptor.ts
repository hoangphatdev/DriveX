import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import type { SuccessEnvelope } from '@drivex/shared';
import { map, Observable } from 'rxjs';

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

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, SuccessEnvelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<SuccessEnvelope<T>> {
    return next.handle().pipe(
      map((payload) => ({
        success: true,
        data: serializeBigInts(payload),
      })),
    );
  }
}
