import type { UserRole } from '@drivex/shared';
import type { Request } from 'express';

/** Access-token payload attached by `JwtAuthGuard`. */
export interface AuthenticatedUser {
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export type DriveXRequest = Request & {
  requestId?: string;
  user?: AuthenticatedUser;
};
