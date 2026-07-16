import { SetMetadata } from '@nestjs/common';

import { UserRole } from '../domain/types';

export const ROLES_KEY = 'roles';

/**
 * Restricts a route to the given role(s). Enforced by `RolesGuard`. Use
 * alongside `JwtAuthGuard` so the principal is present.
 *
 *   @Roles('admin')
 *   @UseGuards(JwtAuthGuard, RolesGuard)
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
