import * as Joi from 'joi';

import { DEFAULT_MAIL_FROM } from './configuration';

/**
 * A bare address (`no-reply@example.com`) or a display-name form
 * (`RepBreak <no-reply@example.com>`), which is what SMTP From/Reply-To accept.
 */
export const MAIL_ADDRESS_PATTERN =
  /^(?:[^<>\r\n]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/;

/**
 * `smtp://[user:password@]host[:port]` or `smtps://…` — a nodemailer connection
 * URL. Deliberately loose beyond the scheme: nodemailer accepts credentials
 * both percent-encoded and with a raw `@` in the user name (it splits on the
 * last `@`), and the trader API's existing value must keep working unchanged.
 */
export const SMTP_URL_PATTERN = /^smtps?:\/\/\S+$/i;

/** `when` condition: the referenced sibling is present and non-blank. */
const isSet = Joi.string().min(1).required();

const mailAddress = () =>
  Joi.string()
    .empty('')
    .pattern(MAIL_ADDRESS_PATTERN, 'email address or "Name <address>"');

/**
 * Schema for all environment variables the API depends on. Validated once at
 * startup so a misconfigured deployment fails fast with a clear message rather
 * than surfacing as a confusing runtime error later.
 *
 * Blank values are treated as unset (`.empty('')`) because docker-compose
 * passes `${VAR:-}` for anything the operator left out.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  SEED_DEMO_DATA: Joi.boolean().default(false),
  CORS_ORIGINS: Joi.string().default('*'),
  PUBLIC_BASE_PATH: Joi.string()
    .allow('')
    .pattern(/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/)
    .default(''),
  // Absolute public URL of this API (origin + base path), used in emailed
  // links. Empty falls back to http://localhost:PORT + PUBLIC_BASE_PATH.
  PUBLIC_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .allow('')
    .default(''),

  DATABASE_HOST: Joi.string().default('localhost'),
  DATABASE_PORT: Joi.number().port().default(5432),
  DATABASE_USER: Joi.string().default('repbreak'),
  DATABASE_PASSWORD: Joi.string().allow('').default('repbreak'),
  DATABASE_NAME: Joi.string().default('repbreak'),
  DATABASE_SYNCHRONIZE: Joi.boolean().default(false),
  DATABASE_LOGGING: Joi.boolean().default(false),
  DATABASE_SSL: Joi.boolean().default(false),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('30d'),
  ADMIN_SESSION_EXPIRES_IN: Joi.string().default('8h'),

  ADMIN_EMAIL: Joi.string().email().default('admin@repbreak.com'),
  ADMIN_PASSWORD: Joi.string().min(8).default('changeme123'),
  ADMIN_DISPLAY_NAME: Joi.string().default('RepBreak Admin'),

  APPLE_BUNDLE_ID: Joi.string().default('com.milleniumgroup.repbreak'),
  GOOGLE_PLAY_PACKAGE_NAME: Joi.string().default('com.repbreak'),
  GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: Joi.string().allow('').default(''),

  // Outbound email (verification links). Two ways to configure delivery:
  //  - SMTP_URL, one connection URL — the variable the multiAgentTrader API on
  //    the same host already uses, so its value can be copied as-is. Setting
  //    it turns delivery on unless MAIL_TRANSPORT says otherwise.
  //  - MAIL_TRANSPORT=smtp with SMTP_HOST (+ PORT / SECURE / USER / PASSWORD).
  // With neither, every email is written to the server log instead
  // (development, tests) and /health reports mail: "log".
  // The From address must be a mailbox the SMTP account may send as, on a
  // domain whose SPF/DKIM authorise that provider, or recipients' DMARC policy
  // quarantines the mail. MAIL_FROM wins over SMTP_FROM (the trader's name).
  SMTP_URL: Joi.string()
    .empty('')
    .pattern(SMTP_URL_PATTERN, 'smtp:// or smtps:// connection URL'),
  MAIL_TRANSPORT: Joi.string()
    .empty('')
    .valid('log', 'smtp')
    .when('SMTP_URL', {
      is: isSet,
      then: Joi.string().default('smtp'),
      otherwise: Joi.string().default('log'),
    }),
  SMTP_FROM: mailAddress(),
  MAIL_FROM: mailAddress().when('SMTP_FROM', {
    is: isSet,
    then: Joi.string().default(Joi.ref('SMTP_FROM')),
    otherwise: Joi.string().default(DEFAULT_MAIL_FROM),
  }),
  MAIL_REPLY_TO: Joi.string()
    .pattern(MAIL_ADDRESS_PATTERN, 'email address or "Name <address>"')
    .allow('')
    .default(''),
  SMTP_HOST: Joi.string()
    .empty('')
    .when('MAIL_TRANSPORT', {
      is: 'smtp',
      then: Joi.string().when('SMTP_URL', {
        is: isSet,
        then: Joi.string().optional(),
        otherwise: Joi.string().required(),
      }),
      otherwise: Joi.string().optional(),
    }),
  SMTP_PORT: Joi.number().port().empty('').default(587),
  SMTP_SECURE: Joi.boolean().empty('').default(false),
  SMTP_USER: Joi.string().allow('').default(''),
  SMTP_PASSWORD: Joi.string().allow('').default(''),
  EMAIL_VERIFICATION_REQUIRED: Joi.boolean().default(true),
  EMAIL_VERIFICATION_TTL_HOURS: Joi.number()
    .integer()
    .min(1)
    .max(720)
    .default(24),
  EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS: Joi.number()
    .integer()
    .min(0)
    .max(3600)
    .default(60),
});
