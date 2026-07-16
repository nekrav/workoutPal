import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Standard bearer-token guard. On failure it raises 401 with the same message
 * regardless of cause, matching what the mobile client maps to
 * `session-expired` / `invalid-credentials`.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(err: any, user: any): TUser {
    if (err || !user) {
      throw err || new UnauthorizedException('Authentication required.');
    }
    return user as TUser;
  }
}
