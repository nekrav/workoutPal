import { ConflictException, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { User } from '../entities';
import {
  EmailVerificationService,
  generateVerificationToken,
  hashVerificationToken,
} from './email-verification.service';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user_1',
    email: 'athlete@example.com',
    displayName: 'Desk Athlete',
    passwordHash: 'x',
    role: 'user',
    status: 'active',
    emailVerifiedAt: null,
    emailVerificationTokenHash: null,
    emailVerificationExpiresAt: null,
    emailVerificationSentAt: null,
    createdAt: new Date('2026-10-01T00:00:00Z'),
    updatedAt: new Date('2026-10-01T00:00:00Z'),
    ...overrides,
  } as User;
}

/** In-memory stand-in for UsersService that mutates the same User object. */
function makeUsers(user: User) {
  return {
    getByIdOrFail: jest.fn(async () => user),
    findByEmailVerificationTokenHash: jest.fn(async (hash: string) =>
      user.emailVerificationTokenHash === hash ? user : null,
    ),
    setEmailVerificationToken: jest.fn(
      async (target: User, hash: string, expiresAt: Date) => {
        target.emailVerificationTokenHash = hash;
        target.emailVerificationExpiresAt = expiresAt;
        return target;
      },
    ),
    markEmailVerificationSent: jest.fn(async (target: User, at: Date) => {
      target.emailVerificationSentAt = at;
      return target;
    }),
    markEmailVerified: jest.fn(async (target: User, at: Date) => {
      target.emailVerifiedAt = target.emailVerifiedAt ?? at;
      target.emailVerificationTokenHash = null;
      target.emailVerificationExpiresAt = null;
      return target;
    }),
  };
}

const config = new ConfigService({
  app: { publicUrl: 'https://siteclinch.com/demos/repbreak' },
  emailVerification: { ttlHours: 24, resendCooldownSeconds: 60 },
});

type MailStub = { send: jest.Mock };

function build(
  user: User,
  mail: MailStub = { send: jest.fn(async () => undefined) },
) {
  const users = makeUsers(user);
  const service = new EmailVerificationService(
    users as any,
    mail as any,
    config,
  );
  return { service, users, mail };
}

/** Pulls the raw token back out of the link we emailed. */
function tokenFromMail(mail: MailStub): string {
  const sent = mail.send.mock.calls[0][0] as { text: string };
  const match = sent.text.match(/verify-email\?token=([A-Za-z0-9_%-]+)/);
  return decodeURIComponent(match![1]);
}

describe('token helpers', () => {
  it('generates distinct URL-safe tokens and stores only a sha256 digest', () => {
    const a = generateVerificationToken();
    const b = generateVerificationToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hashVerificationToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashVerificationToken(a)).not.toContain(a);
  });
});

describe('EmailVerificationService', () => {
  it('sendVerificationEmail stores the hash, emails the raw token, records sentAt', async () => {
    const user = makeUser();
    const { service, mail } = build(user);

    await service.sendVerificationEmail(user);

    expect(mail.send).toHaveBeenCalledTimes(1);
    const sent = mail.send.mock.calls[0][0];
    expect(sent.to).toBe('athlete@example.com');
    expect(sent.subject).toBe('Confirm your RepBreak email');
    const token = tokenFromMail(mail);
    expect(sent.text).toContain(
      `https://siteclinch.com/demos/repbreak/v1/auth/verify-email?token=${token}`,
    );
    expect(user.emailVerificationTokenHash).toBe(hashVerificationToken(token));
    expect(user.emailVerificationTokenHash).not.toBe(token);
    expect(user.emailVerificationExpiresAt!.getTime()).toBeGreaterThan(
      Date.now() + 23 * 3600 * 1000,
    );
    expect(user.emailVerificationSentAt).toBeInstanceOf(Date);
  });

  it('sign-up hook swallows mailer failures and leaves the account intact', async () => {
    const user = makeUser();
    const mail: MailStub = {
      send: jest
        .fn()
        .mockRejectedValue(new Error('ECONNREFUSED 127.0.0.1:587')),
    };
    const { service } = build(user, mail);

    await expect(service.sendInitialVerificationEmail(user)).resolves.toBe(
      false,
    );
    expect(user.emailVerifiedAt).toBeNull();
    // Nothing was handed to the mailer, so no cooldown starts.
    expect(user.emailVerificationSentAt).toBeNull();
  });

  it('verify() flips the account and burns the token', async () => {
    const user = makeUser();
    const { service, mail } = build(user);
    await service.sendVerificationEmail(user);
    const token = tokenFromMail(mail);

    const first = await service.verify(token);
    expect(first.outcome).toBe('verified');
    expect(first.user?.emailVerifiedAt).toBeInstanceOf(Date);
    expect(user.emailVerificationTokenHash).toBeNull();

    // Replaying the same link no longer matches anything.
    const second = await service.verify(token);
    expect(second).toEqual({ outcome: 'invalid', user: null });
  });

  it('verify() rejects garbage, oversized and expired tokens without side effects', async () => {
    const user = makeUser();
    const { service, mail } = build(user);
    await service.sendVerificationEmail(user);
    const token = tokenFromMail(mail);

    expect(await service.verify('')).toEqual({
      outcome: 'invalid',
      user: null,
    });
    expect(await service.verify('x'.repeat(300))).toEqual({
      outcome: 'invalid',
      user: null,
    });
    expect(await service.verify(token.slice(0, -1) + '!')).toEqual({
      outcome: 'invalid',
      user: null,
    });

    user.emailVerificationExpiresAt = new Date(Date.now() - 1000);
    expect(await service.verify(token)).toEqual({
      outcome: 'expired',
      user: null,
    });
    expect(user.emailVerifiedAt).toBeNull();
  });

  it('verify() honours a link clicked after an admin already verified the account', async () => {
    const adminVerifiedAt = new Date('2026-10-20T10:00:00Z');
    const user = makeUser();
    const { service, mail } = build(user);
    await service.sendVerificationEmail(user);
    const token = tokenFromMail(mail);
    user.emailVerifiedAt = adminVerifiedAt;

    const result = await service.verify(token);
    expect(result.outcome).toBe('verified');
    expect(result.user?.emailVerifiedAt).toBe(adminVerifiedAt);
    expect(user.emailVerificationTokenHash).toBeNull();
  });

  it('resend() refuses already-verified accounts with 409', async () => {
    const user = makeUser({ emailVerifiedAt: new Date() });
    const { service, mail } = build(user);
    await expect(service.resend(user.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('resend() enforces the cooldown with 429, then sends a fresh token', async () => {
    const user = makeUser();
    const { service, mail } = build(user);
    await service.sendVerificationEmail(user);
    const firstHash = user.emailVerificationTokenHash;

    await expect(service.resend(user.id)).rejects.toMatchObject({
      status: 429,
    });
    expect(mail.send).toHaveBeenCalledTimes(1);

    user.emailVerificationSentAt = new Date(Date.now() - 61_000);
    await expect(service.resend(user.id)).resolves.toEqual({
      email: 'athlete@example.com',
    });
    expect(mail.send).toHaveBeenCalledTimes(2);
    expect(user.emailVerificationTokenHash).not.toBe(firstHash);
  });

  it('resend() reports a mailer outage as 503', async () => {
    const user = makeUser();
    const mail: MailStub = {
      send: jest.fn().mockRejectedValue(new Error('smtp down')),
    };
    const { service } = build(user, mail);
    await expect(service.resend(user.id)).rejects.toMatchObject({
      status: 503,
    });
    const error = await service.resend(user.id).catch((e) => e);
    expect(error).toBeInstanceOf(HttpException);
  });
});
