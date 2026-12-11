import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { DriveXRequest } from '../types/request';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<DriveXRequest>();
    return request.user;
  },
);
