import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';

import { AppConfig, EmailVerificationConfig } from '../config/configuration';
import { User } from '../entities';
import { MailService } from '../mail/mail.service';
import { buildVerificationEmail } from '../mail/templates/verification-email';
import { UsersService } from '../users/users.service';

export type VerifyEmailOutcome = 'verified' | 'expired' | 'invalid';

export interface VerifyEmailResult {
  outcome: VerifyEmailOutcome;
  /** Present only when `outcome` is `verified`. */
  user: User | null;
}

/** 256 bits of entropy, URL-safe, no padding: ~43 characters. */
export function generateVerificationToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Only this digest is persisted; the raw token lives in the emailed link. */
export function hashVerificationToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

const MAX_TOKEN_LENGTH = 256;

/**
 * Email ownership verification.
 *
 * Sign-up never waits on this: the account and session are created first and
 * the email is sent best-effort. Verification matters for exactly one thing —
 * appearing on the public leaderboard — so a failed or delayed email degrades
 * gracefully (the user can resend from the app) instead of locking anyone out.
 */
@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger('EmailVerification');
  private readonly publicUrl: string;
  private readonly settings: EmailVerificationConfig;

  constructor(
    private readonly users: UsersService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.publicUrl = config.get<AppConfig>('app')!.publicUrl;
    this.settings = config.get<EmailVerificationConfig>('emailVerification')!;
  }

  /** The link placed in the email. GET renders a small confirmation page. */
  verifyUrlFor(token: string): string {
    return `${this.publicUrl}/v1/auth/verify-email?token=${encodeURIComponent(token)}`;
  }

  /**
   * Issues a fresh token (replacing any earlier one) and emails it. Throws if
   * the mailer rejects the message; the stored token is left in place so a
   * later resend simply overwrites it.
   */
  async sendVerificationEmail(user: User): Promise<void> {
    const token = generateVerificationToken();
    const expiresAt = new Date(
      Date.now() + this.settings.ttlHours * 60 * 60 * 1000,
    );
    const pending = await this.users.setEmailVerificationToken(
      user,
      hashVerificationToken(token),
      expiresAt,
    );

    const content = buildVerificationEmail({
      displayName: pending.displayName,
      verifyUrl: this.verifyUrlFor(token),
      ttlHours: this.settings.ttlHours,
    });
    await this.mail.send({ to: pending.email, ...content });

    await this.users.markEmailVerificationSent(pending, new Date());
  }

  /**
   * Sign-up hook. Best effort by design: a mail outage must never turn into a
   * failed registration. Returns whether the email was handed to the mailer.
   */
  async sendInitialVerificationEmail(user: User): Promise<boolean> {
    try {
      await this.sendVerificationEmail(user);
      return true;
    } catch (error) {
      this.logger.error(
        `Could not send the verification email for ${user.id} (${user.email}): ${describe(error)}. ` +
          'The account was created; the user can request a new email from the app.',
      );
      return false;
    }
  }

  /**
   * User-initiated resend. 409 if already verified, 429 while the cooldown
   * from the previous email is running, 503 if the mailer fails.
   */
  async resend(userId: string): Promise<{ email: string }> {
    const user = await this.users.getByIdOrFail(userId);

    if (user.emailVerifiedAt) {
      throw new ConflictException('This email is already verified.');
    }

    const lastSentAt = user.emailVerificationSentAt?.getTime() ?? 0;
    const waitMs =
      lastSentAt + this.settings.resendCooldownSeconds * 1000 - Date.now();
    if (waitMs > 0) {
      const seconds = Math.ceil(waitMs / 1000);
      throw new HttpException(
        `Please wait ${seconds} second${seconds === 1 ? '' : 's'} before requesting another email.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    try {
      await this.sendVerificationEmail(user);
    } catch (error) {
      this.logger.error(
        `Resend failed for ${user.id} (${user.email}): ${describe(error)}`,
      );
      throw new ServiceUnavailableException(
        'We could not send the verification email right now. Please try again in a few minutes.',
      );
    }

    return { email: user.email };
  }

  /**
   * Redeems a token from the link. Every outcome is reported, never thrown, so
   * the HTML page and the JSON endpoint can each phrase it for their audience.
   */
  async verify(token: string): Promise<VerifyEmailResult> {
    if (!token || token.length > MAX_TOKEN_LENGTH) {
      return { outcome: 'invalid', user: null };
    }

    const user = await this.users.findByEmailVerificationTokenHash(
      hashVerificationToken(token),
    );
    if (!user) {
      return { outcome: 'invalid', user: null };
    }

    // Verified by another route (e.g. an admin) while a link was outstanding:
    // honour the click and clear the leftover token.
    if (user.emailVerifiedAt) {
      const cleared = await this.users.markEmailVerified(
        user,
        user.emailVerifiedAt,
      );
      return { outcome: 'verified', user: cleared };
    }

    const expiresAt = user.emailVerificationExpiresAt?.getTime() ?? 0;
    if (expiresAt <= Date.now()) {
      return { outcome: 'expired', user: null };
    }

    const verified = await this.users.markEmailVerified(user, new Date());
    this.logger.log(`Email verified for ${verified.id}`);
    return { outcome: 'verified', user: verified };
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
