import configuration, { DEFAULT_MAIL_FROM, MailConfig } from './configuration';

/**
 * The factory must agree with env.validation.ts about defaults, and must also
 * cope with the empty strings docker-compose passes for unset variables — the
 * validator leaves those untouched in process.env, so the factory sees ''.
 */
const MAIL_KEYS = [
  'MAIL_TRANSPORT',
  'MAIL_FROM',
  'SMTP_FROM',
  'MAIL_REPLY_TO',
  'SMTP_URL',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURE',
  'SMTP_USER',
  'SMTP_PASSWORD',
] as const;

const TRADER_SMTP_URL =
  'smtp://no-reply%40shared-flow.com:secret@smtp.office365.com:587';

const saved: Partial<Record<(typeof MAIL_KEYS)[number], string>> = {};

beforeAll(() => {
  for (const key of MAIL_KEYS) {
    saved[key] = process.env[key];
  }
});

afterAll(() => {
  for (const key of MAIL_KEYS) {
    if (saved[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = saved[key];
    }
  }
});

function mailConfig(
  env: Partial<Record<(typeof MAIL_KEYS)[number], string>>,
): MailConfig {
  for (const key of MAIL_KEYS) {
    delete process.env[key];
  }
  Object.assign(process.env, env);
  return configuration().mail;
}

describe('configuration().mail', () => {
  it('logs instead of sending when nothing is configured', () => {
    expect(mailConfig({})).toEqual({
      transport: 'log',
      from: DEFAULT_MAIL_FROM,
      replyTo: null,
      smtp: null,
    });
  });

  it('treats blank values (compose `${VAR:-}`) exactly like unset ones', () => {
    const blank = Object.fromEntries(
      MAIL_KEYS.map((key) => [key, '']),
    ) as Record<(typeof MAIL_KEYS)[number], string>;
    expect(mailConfig(blank)).toEqual({
      transport: 'log',
      from: DEFAULT_MAIL_FROM,
      replyTo: null,
      smtp: null,
    });
  });

  it("delivers through the trader API's SMTP_URL as soon as it is set", () => {
    const mail = mailConfig({ SMTP_URL: TRADER_SMTP_URL });
    expect(mail.transport).toBe('smtp');
    expect(mail.from).toBe(DEFAULT_MAIL_FROM);
    expect(mail.smtp?.url).toBe(TRADER_SMTP_URL);
  });

  it('takes the From from SMTP_FROM, with MAIL_FROM overriding it', () => {
    expect(
      mailConfig({
        SMTP_URL: TRADER_SMTP_URL,
        SMTP_FROM: 'Shared Flow <no-reply@shared-flow.com>',
      }).from,
    ).toBe('Shared Flow <no-reply@shared-flow.com>');
    expect(
      mailConfig({
        SMTP_URL: TRADER_SMTP_URL,
        SMTP_FROM: 'Shared Flow <no-reply@shared-flow.com>',
        MAIL_FROM: 'RepBreak <no-reply@shared-flow.com>',
      }).from,
    ).toBe('RepBreak <no-reply@shared-flow.com>');
  });

  it('lets MAIL_TRANSPORT=log silence a configured SMTP_URL', () => {
    const mail = mailConfig({
      SMTP_URL: TRADER_SMTP_URL,
      MAIL_TRANSPORT: 'log',
    });
    expect(mail.transport).toBe('log');
    expect(mail.smtp).toBeNull();
  });

  it('builds the discrete SMTP settings when there is no URL', () => {
    const mail = mailConfig({
      MAIL_TRANSPORT: 'smtp',
      SMTP_HOST: 'smtp.office365.com',
      SMTP_PORT: '',
      SMTP_SECURE: '',
      SMTP_USER: 'no-reply@shared-flow.com',
      SMTP_PASSWORD: 'secret',
      MAIL_REPLY_TO: ' support@shared-flow.com ',
    });
    expect(mail.transport).toBe('smtp');
    expect(mail.replyTo).toBe('support@shared-flow.com');
    expect(mail.smtp).toEqual({
      url: null,
      host: 'smtp.office365.com',
      port: 587,
      secure: false,
      user: 'no-reply@shared-flow.com',
      password: 'secret',
    });
  });

  it('keeps the discrete values alongside the URL (the service ignores them)', () => {
    const mail = mailConfig({
      SMTP_URL: TRADER_SMTP_URL,
      SMTP_HOST: 'old.example',
      SMTP_PORT: '2525',
      SMTP_SECURE: 'true',
    });
    expect(mail.smtp).toEqual({
      url: TRADER_SMTP_URL,
      host: 'old.example',
      port: 2525,
      secure: true,
      user: '',
      password: '',
    });
  });
});
