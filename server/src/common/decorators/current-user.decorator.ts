import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { UserRole, UserStatus } from '../domain/types';

/** The authenticated principal attached to a request by the JWT strategy. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
}

/**
 * Injects the authenticated user (populated by `JwtStrategy.validate`) into a
 * controller handler: `@CurrentUser() user: AuthenticatedUser`.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
