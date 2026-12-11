import { createHash, randomBytes } from 'node:crypto';

/** Refresh tokens are opaque; only their SHA-256 hex digest is persisted. */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

export interface RequestMeta {
  userAgent?: string;
  ip?: string;
}
