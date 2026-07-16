import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Authenticates when a valid bearer token is present, but never rejects: an
 * anonymous request simply arrives with `req.user` undefined. Used by the
 * leaderboard, which is viewable signed-out (as a preview) yet highlights the
 * caller's own row when signed in.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(_err: any, user: any): TUser {
    return (user || undefined) as TUser;
  }

  // Never block the request; validation still runs to populate req.user.
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      await super.canActivate(context);
    } catch {
      // ignore — anonymous access is allowed
    }
    return true;
  }
}
