import { DEFAULT_MAIL_FROM } from './configuration';
import { envValidationSchema } from './env.validation';

const base = { JWT_SECRET: 'a-sufficiently-long-secret' };

// The same value the multiAgentTrader API on this host reads from SMTP_URL.
const TRADER_SMTP_URL =
  'smtp://no-reply%40shared-flow.com:secret@smtp.office365.com:587';

const validate = (env: Record<string, unknown>) =>
  envValidationSchema.validate(
    { ...base, ...env },
    { allowUnknown: true, abortEarly: false },
  );

const errorKeys = (env: Record<string, unknown>) =>
  validate(env).error?.details.map((detail) => detail.path.join('.')) ?? [];

describe('mail environment validation', () => {
  it('defaults to the log transport and the shared-flow.com sender', () => {
    const { error, value } = validate({});
    expect(error).toBeUndefined();
    expect(value.MAIL_TRANSPORT).toBe('log');
    expect(value.MAIL_FROM).toBe(DEFAULT_MAIL_FROM);
    expect(value.MAIL_FROM).toBe('RepBreak <no-reply@shared-flow.com>');
    expect(value.SMTP_URL).toBeUndefined();
    expect(value.SMTP_PORT).toBe(587);
    expect(value.EMAIL_VERIFICATION_TTL_HOURS).toBe(24);
    expect(value.EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS).toBe(60);
  });

  it('treats the empty strings docker-compose passes for unset variables as unset', () => {
    const { error, value } = validate({
      MAIL_TRANSPORT: '',
      MAIL_FROM: '',
      SMTP_FROM: '',
      SMTP_URL: '',
      SMTP_HOST: '',
      SMTP_PORT: '',
      SMTP_SECURE: '',
    });
    expect(error).toBeUndefined();
    expect(value.MAIL_TRANSPORT).toBe('log');
    expect(value.MAIL_FROM).toBe(DEFAULT_MAIL_FROM);
    expect(value.SMTP_PORT).toBe(587);
    expect(value.SMTP_SECURE).toBe(false);
  });

  it("turns delivery on with the trader API's SMTP_URL and SMTP_FROM alone", () => {
    const { error, value } = validate({
      SMTP_URL: TRADER_SMTP_URL,
      SMTP_FROM: 'Shared Flow <no-reply@shared-flow.com>',
    });
    expect(error).toBeUndefined();
    expect(value.MAIL_TRANSPORT).toBe('smtp');
    expect(value.SMTP_URL).toBe(TRADER_SMTP_URL);
    expect(value.MAIL_FROM).toBe('Shared Flow <no-reply@shared-flow.com>');
    expect(value.SMTP_HOST).toBeUndefined();
  });

  it('uses the default sender when only SMTP_URL is set', () => {
    const { error, value } = validate({ SMTP_URL: TRADER_SMTP_URL });
    expect(error).toBeUndefined();
    expect(value.MAIL_TRANSPORT).toBe('smtp');
    expect(value.MAIL_FROM).toBe(DEFAULT_MAIL_FROM);
  });

  it('accepts the raw-@ user name form of SMTP_URL that nodemailer also parses', () => {
    expect(
      validate({
        SMTP_URL:
          'smtp://no-reply@shared-flow.com:secret@smtp.office365.com:587',
      }).error,
    ).toBeUndefined();
    expect(
      validate({ SMTP_URL: 'smtps://user:pass@smtp.example.com' }).error,
    ).toBeUndefined();
  });

  it('lets MAIL_FROM override SMTP_FROM', () => {
    const { error, value } = validate({
      SMTP_URL: TRADER_SMTP_URL,
      SMTP_FROM: 'Shared Flow <no-reply@shared-flow.com>',
      MAIL_FROM: 'RepBreak <no-reply@shared-flow.com>',
    });
    expect(error).toBeUndefined();
    expect(value.MAIL_FROM).toBe('RepBreak <no-reply@shared-flow.com>');
  });

  it('lets MAIL_TRANSPORT=log silence a configured SMTP_URL', () => {
    const { error, value } = validate({
      SMTP_URL: TRADER_SMTP_URL,
      MAIL_TRANSPORT: 'log',
    });
    expect(error).toBeUndefined();
    expect(value.MAIL_TRANSPORT).toBe('log');
  });

  it('requires SMTP_HOST for MAIL_TRANSPORT=smtp without SMTP_URL, but not a From', () => {
    const keys = errorKeys({ MAIL_TRANSPORT: 'smtp' });
    expect(keys).toEqual(['SMTP_HOST']);
    expect(errorKeys({ MAIL_TRANSPORT: 'smtp', SMTP_HOST: '' })).toEqual([
      'SMTP_HOST',
    ]);
  });

  it('does not require SMTP_HOST when MAIL_TRANSPORT=smtp comes with SMTP_URL', () => {
    expect(
      errorKeys({ MAIL_TRANSPORT: 'smtp', SMTP_URL: TRADER_SMTP_URL }),
    ).toEqual([]);
  });

  it('accepts a complete discrete smtp configuration', () => {
    const { error, value } = validate({
      MAIL_TRANSPORT: 'smtp',
      MAIL_FROM: 'RepBreak <no-reply@shared-flow.com>',
      SMTP_HOST: 'smtp.office365.com',
      SMTP_PORT: '587',
      SMTP_USER: 'no-reply@shared-flow.com',
      SMTP_PASSWORD: 'secret',
      PUBLIC_URL: 'https://siteclinch.com/demos/repbreak',
    });
    expect(error).toBeUndefined();
    expect(value.SMTP_PORT).toBe(587);
    expect(value.SMTP_HOST).toBe('smtp.office365.com');
  });

  it('rejects malformed senders, transports and connection URLs', () => {
    expect(errorKeys({ MAIL_FROM: 'not an address' })).toEqual(['MAIL_FROM']);
    expect(errorKeys({ MAIL_FROM: 'Name <nope>' })).toEqual(['MAIL_FROM']);
    expect(errorKeys({ SMTP_FROM: 'nope' })).toContain('SMTP_FROM');
    expect(errorKeys({ MAIL_TRANSPORT: 'sendgrid' })).toEqual([
      'MAIL_TRANSPORT',
    ]);
    expect(errorKeys({ SMTP_URL: 'http://user:pass@host:587' })).toEqual([
      'SMTP_URL',
    ]);
    expect(errorKeys({ SMTP_URL: 'smtp.office365.com:587' })).toEqual([
      'SMTP_URL',
    ]);
    expect(errorKeys({ SMTP_URL: 'smtp://has space@host' })).toEqual([
      'SMTP_URL',
    ]);
  });

  it('accepts a bare address as From and rejects a non-http PUBLIC_URL', () => {
    expect(
      validate({ MAIL_FROM: 'no-reply@shared-flow.com' }).error,
    ).toBeUndefined();
    expect(validate({ PUBLIC_URL: 'ftp://example.com' }).error).toBeDefined();
    expect(
      validate({ PUBLIC_URL: 'https://example.com/base' }).error,
    ).toBeUndefined();
  });
});
