import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { JwtConfig } from '../config/configuration';
import { User } from '../entities';
import { UsersService } from '../users/users.service';
import { AuthSessionDto } from './dto/auth-response.dto';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { EmailVerificationService } from './email-verification.service';
import { PasswordService } from './password.service';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly verification: EmailVerificationService,
  ) {}

  /**
   * Creates an account and returns a fresh session. 409 on a taken email.
   * When verification is enabled, only leaderboard eligibility waits for the
   * email confirmation. Deployments can explicitly waive that requirement.
   */
  async signUp(input: SignUpDto): Promise<AuthSessionDto> {
    const requiresVerification = this.config.get<boolean>(
      'EMAIL_VERIFICATION_REQUIRED',
      true,
    );
    const user = await this.users.createUser({
      email: input.email,
      password: input.password,
      displayName: input.displayName,
      emailVerified: !requiresVerification,
    });
    if (requiresVerification) {
      await this.verification.sendInitialVerificationEmail(user);
    }
    return this.buildSession(user);
  }

  /** Verifies credentials and returns a session. 401 on any mismatch. */
  async signIn(input: SignInDto): Promise<AuthSessionDto> {
    const user = await this.validateCredentials(input.email, input.password);
    return this.buildSession(user);
  }

  /**
   * Looks up a user by email and verifies the password. Returns the user or
   * throws 401 with an identical message whether the email is unknown or the
   * password is wrong (no account enumeration). Suspended accounts are rejected.
   */
  async validateCredentials(email: string, password: string): Promise<User> {
    const user = await this.users.findByEmail(email);

    if (!user || !(await this.passwords.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Wrong email or password.');
    }

    if (user.status === 'suspended') {
      throw new UnauthorizedException('This account has been suspended.');
    }

    return user;
  }

  /** Issues a signed JWT for a user, optionally with a custom lifetime. */
  issueToken(user: User, expiresIn?: string): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return this.jwt.sign(payload, {
      expiresIn: expiresIn ?? this.config.get<JwtConfig>('jwt')!.expiresIn,
    });
  }

  private buildSession(user: User): AuthSessionDto {
    return {
      account: this.users.toAccount(user),
      token: this.issueToken(user),
    };
  }
}
