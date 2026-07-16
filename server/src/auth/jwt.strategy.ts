import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { JwtConfig } from '../config/configuration';
import { UsersService } from '../users/users.service';

export interface JwtPayload {
  /** Subject — the user id. */
  sub: string;
  email: string;
  role: string;
}

/**
 * Validates bearer tokens for the mobile API and the admin panel. The token is
 * accepted from either the `Authorization: Bearer` header (mobile) or the
 * `admin_session` cookie (browser panel), then the account is re-loaded to
 * ensure it still exists and has not been suspended since the token was issued.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (req) => req?.cookies?.admin_session ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get<JwtConfig>('jwt')!.secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.users.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Please sign in again.');
    }

    if (user.status === 'suspended') {
      throw new UnauthorizedException('This account has been suspended.');
    }

    return this.users.toAuthenticated(user);
  }
}
