import type {
  ErrorEnvelope,
  PaginationMeta,
  SuccessEnvelope,
} from '@drivex/shared';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details: unknown[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<SuccessEnvelope<T>> {
  const { body, headers, ...init } = options;
  const hasBody = body !== undefined;
  const isFormData = body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(hasBody ? { body: isFormData ? body : JSON.stringify(body) } : {}),
  });

  if (response.status === 204) {
    return { success: true, data: null as T };
  }

  const parsed = await parseBody(response);

  if (!response.ok) {
    const envelope = parsed as ErrorEnvelope | null;
    throw new ApiError(
      envelope?.error?.code ?? 'REQUEST_FAILED',
      envelope?.error?.message ?? `Request failed with status ${response.status}.`,
      response.status,
      envelope?.error?.details ?? [],
    );
  }

  const envelope = parsed as SuccessEnvelope<T> | null;
  if (!envelope || envelope.success !== true) {
    throw new ApiError('INVALID_RESPONSE', 'The API returned an unexpected response shape.', 500);
  }

  return envelope;
}

export async function apiGet<T>(path: string, init?: RequestOptions): Promise<T> {
  return (await request<T>(path, { ...init, method: 'GET' })).data;
}

export async function apiGetPaginated<T>(
  path: string,
  init?: RequestOptions,
): Promise<PaginatedResponse<T>> {
  const envelope = await request<T[]>(path, { ...init, method: 'GET' });

  if (!envelope.meta) {
    throw new ApiError('INVALID_RESPONSE', 'The API response is missing pagination meta.', 500);
  }

  return { data: envelope.data, meta: envelope.meta };
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return (await request<T>(path, { method: 'POST', body })).data;
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  return (await request<T>(path, { method: 'POST', body: formData })).data;
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return (await request<T>(path, { method: 'PATCH', body })).data;
}

export async function apiDelete<T>(path: string): Promise<T> {
  return (await request<T>(path, { method: 'DELETE' })).data;
}
