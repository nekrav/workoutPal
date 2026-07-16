import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

import { JwtPayload } from '../../auth/jwt.strategy';
import { UsersService } from '../../users/users.service';

/**
 * Protects the server-rendered admin panel. Reads the `admin_session` cookie,
 * verifies the JWT, re-loads the account and requires an active `admin` role.
 * On any failure it raises 401 — the global exception filter turns that into a
 * redirect to the login page for `/admin/*` routes.
 */
@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = request.cookies?.admin_session;

    if (!token) {
      throw new UnauthorizedException();
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException();
    }

    const user = await this.users.findById(payload.sub);
    if (!user || user.role !== 'admin' || user.status !== 'active') {
      throw new UnauthorizedException();
    }

    (request as Request & { user: unknown }).user =
      this.users.toAuthenticated(user);
    return true;
  }
}
