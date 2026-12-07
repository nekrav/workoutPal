/**
 * Typed configuration factory. Reads the (already-validated) environment into a
 * structured object consumed via `ConfigService` throughout the app.
 */
export interface AppConfig {
  env: string;
  port: number;
  corsOrigins: string[] | '*';
  /**
   * Absolute public origin + base path of this API as users reach it, e.g.
   * `https://siteclinch.com/demos/repbreak`. Used to build the links we put in
   * emails; never derived from request headers (those are attacker-controlled).
   */
  publicUrl: string;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
  ssl: boolean;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
  adminSessionExpiresIn: string;
}

export interface AdminSeedConfig {
  email: string;
  password: string;
  displayName: string;
}

export interface PurchasesConfig {
  appleBundleId: string;
  googlePackageName: string;
  googleServiceAccountJson: string;
}

/**
 * `smtp` delivers through a real SMTP server. `log` delivers nothing and
 * writes the message to the application log instead — the right default for
 * development and tests, and a loud warning in production.
 */
export type MailTransport = 'smtp' | 'log';

/**
 * How to reach the SMTP server. `url` is `SMTP_URL`, a nodemailer connection
 * URL such as `smtp://user:password@smtp.office365.com:587` — the one variable
 * the multiAgentTrader API on the same EC2 host uses for its mail, so a single
 * value can be shared by both deployments. When it is set the discrete
 * `SMTP_*` fields are ignored.
 */
export interface SmtpConfig {
  url: string | null;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
}

export interface MailConfig {
  transport: MailTransport;
  /**
   * The From header on every email: `MAIL_FROM`, else `SMTP_FROM` (the trader
   * API's name for the same setting), else `DEFAULT_MAIL_FROM`.
   */
  from: string;
  replyTo: string | null;
  smtp: SmtpConfig | null;
}

export interface EmailVerificationConfig {
  /** How long a verification link stays valid. */
  ttlHours: number;
  /** Minimum gap between two verification emails to the same account. */
  resendCooldownSeconds: number;
}

/**
 * The sender used when neither `MAIL_FROM` nor `SMTP_FROM` is set: the
 * shared-flow.com no-reply mailbox (Microsoft 365) that the trader API on the
 * same host already sends from. repbreak.com has no mail service of its own.
 */
export const DEFAULT_MAIL_FROM = 'RepBreak <no-reply@shared-flow.com>';

const parseBool = (value: string | undefined, fallback = false): boolean => {
  if (value === undefined) {
    return fallback;
  }
  return value === 'true' || value === '1';
};

const parseOrigins = (value: string | undefined): string[] | '*' => {
  if (!value || value.trim() === '*') {
    return '*';
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const trimSlashes = (value: string): string => value.replace(/\/+$/, '');

/** Trimmed value, or null for unset / blank (compose passes `${VAR:-}` as ''). */
const nonEmpty = (value: string | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/**
 * Explicit `PUBLIC_URL` wins. Otherwise fall back to the local listen address
 * plus the configured base path, which is right for development and makes a
 * missing setting obvious in any emailed link.
 */
const resolvePublicUrl = (): string => {
  const explicit = nonEmpty(process.env.PUBLIC_URL);
  if (explicit) {
    return trimSlashes(explicit);
  }
  const port = process.env.PORT ?? '3000';
  const basePath = trimSlashes(process.env.PUBLIC_BASE_PATH ?? '');
  return `http://localhost:${port}${basePath}`;
};

/**
 * An explicit `MAIL_TRANSPORT` always wins. Otherwise a configured `SMTP_URL`
 * means "deliver" — exactly how the trader API treats that variable — and no
 * SMTP settings at all means "log". This mirrors the defaults in
 * env.validation.ts because a variable that reaches us as an empty string is
 * left as-is in process.env by the validator.
 */
const resolveMailTransport = (): MailTransport => {
  const explicit = nonEmpty(process.env.MAIL_TRANSPORT);
  if (explicit) {
    return explicit === 'smtp' ? 'smtp' : 'log';
  }
  return nonEmpty(process.env.SMTP_URL) ? 'smtp' : 'log';
};

const resolveMailFrom = (): string =>
  nonEmpty(process.env.MAIL_FROM) ??
  nonEmpty(process.env.SMTP_FROM) ??
  DEFAULT_MAIL_FROM;

export default () => {
  const mailTransport = resolveMailTransport();
  return {
    seedDemo:
      process.env.NODE_ENV !== 'production' &&
      parseBool(process.env.SEED_DEMO_DATA),
    app: {
      env: process.env.NODE_ENV ?? 'development',
      port: parseInt(process.env.PORT ?? '3000', 10),
      corsOrigins: parseOrigins(process.env.CORS_ORIGINS),
      publicUrl: resolvePublicUrl(),
    } satisfies AppConfig,
    database: {
      host: process.env.DATABASE_HOST ?? 'localhost',
      port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
      username: process.env.DATABASE_USER ?? 'repbreak',
      password: process.env.DATABASE_PASSWORD ?? 'repbreak',
      database: process.env.DATABASE_NAME ?? 'repbreak',
      synchronize: parseBool(process.env.DATABASE_SYNCHRONIZE),
      logging: parseBool(process.env.DATABASE_LOGGING),
      ssl: parseBool(process.env.DATABASE_SSL),
    } satisfies DatabaseConfig,
    jwt: {
      secret: process.env.JWT_SECRET ?? 'change-me',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '30d',
      adminSessionExpiresIn: process.env.ADMIN_SESSION_EXPIRES_IN ?? '8h',
    } satisfies JwtConfig,
    adminSeed: {
      email: process.env.ADMIN_EMAIL ?? 'admin@repbreak.com',
      password: process.env.ADMIN_PASSWORD ?? 'changeme123',
      displayName: process.env.ADMIN_DISPLAY_NAME ?? 'RepBreak Admin',
    } satisfies AdminSeedConfig,
    purchases: {
      appleBundleId:
        process.env.APPLE_BUNDLE_ID ?? 'com.milleniumgroup.repbreak',
      googlePackageName: process.env.GOOGLE_PLAY_PACKAGE_NAME ?? 'com.repbreak',
      googleServiceAccountJson:
        process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON ?? '',
    } satisfies PurchasesConfig,
    mail: {
      transport: mailTransport,
      from: resolveMailFrom(),
      replyTo: nonEmpty(process.env.MAIL_REPLY_TO),
      smtp:
        mailTransport === 'smtp'
          ? {
              url: nonEmpty(process.env.SMTP_URL),
              host: nonEmpty(process.env.SMTP_HOST) ?? '',
              port: parseInt(nonEmpty(process.env.SMTP_PORT) ?? '587', 10),
              secure: parseBool(nonEmpty(process.env.SMTP_SECURE) ?? undefined),
              user: process.env.SMTP_USER ?? '',
              password: process.env.SMTP_PASSWORD ?? '',
            }
          : null,
    } satisfies MailConfig,
    emailVerification: {
      ttlHours: parseInt(process.env.EMAIL_VERIFICATION_TTL_HOURS ?? '24', 10),
      resendCooldownSeconds: parseInt(
        process.env.EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS ?? '60',
        10,
      ),
    } satisfies EmailVerificationConfig,
  };
};
