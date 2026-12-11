import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@drivex/shared';

export const ROLES_KEY = 'roles';

/** Restricts a route to the documented persisted roles (`BR-09`). */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
