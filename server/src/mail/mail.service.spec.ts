import { ConfigService } from '@nestjs/config';

const sendMail: jest.Mock = jest.fn(async () => ({
  messageId: '<abc@smtp.example>',
}));
const verify: jest.Mock = jest.fn(async () => true);
const createTransport: jest.Mock = jest.fn(() => ({ sendMail, verify }));

jest.mock('nodemailer', () => ({
  createTransport: (...args: unknown[]) => createTransport(...args),
}));

// jest.mock is hoisted above imports, so the service sees the stubbed module.
import { describeSmtpTarget, MailService } from './mail.service';

const FROM = 'RepBreak <no-reply@shared-flow.com>';

const message = {
  to: 'athlete@example.com',
  subject: 'Confirm your RepBreak email',
  text: 'plain',
  html: '<p>html</p>',
};

function buildService(mail: Record<string, unknown>, env = 'development') {
  return new MailService(
    new ConfigService({
      app: { env, publicUrl: 'http://localhost:3000' },
      mail: {
        transport: 'log',
        from: FROM,
        replyTo: null,
        smtp: null,
        ...mail,
      },
    }),
  );
}

beforeEach(() => {
  sendMail.mockClear();
  verify.mockClear();
  createTransport.mockClear();
});

describe('MailService (log transport)', () => {
  it('does not open an SMTP connection and records what it would have sent', async () => {
    const service = buildService({});
    expect(createTransport).not.toHaveBeenCalled();
    expect(service.transport).toBe('log');

    const sent = await service.send(message);

    expect(sent).toMatchObject({ ...message, from: FROM, replyTo: null });
    expect(sent.messageId).toMatch(/^log-/);
    expect(service.recentMessages()).toEqual([sent]);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('keeps only the most recent fifty messages', async () => {
    const service = buildService({});
    for (let index = 0; index < 55; index += 1) {
      await service.send({ ...message, to: `u${index}@example.com` });
    }
    const recent = service.recentMessages();
    expect(recent).toHaveLength(50);
    expect(recent[0].to).toBe('u5@example.com');
    expect(recent[49].to).toBe('u54@example.com');
  });

  it('warns in production that nothing is being delivered and how to fix it', async () => {
    const service = buildService({}, 'production');
    const warn = jest
      .spyOn((service as any).logger, 'warn')
      .mockImplementation(() => undefined);
    await service.onModuleInit();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('MAIL_TRANSPORT=log'),
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('SMTP_URL'));
  });
});

describe('MailService (smtp transport, discrete SMTP_* settings)', () => {
  const smtp = {
    url: null,
    host: 'smtp.office365.com',
    port: 587,
    secure: false,
    user: 'no-reply@shared-flow.com',
    password: 'secret',
  };

  it('configures nodemailer from SMTP_* with auth and bounded timeouts', () => {
    buildService({ transport: 'smtp', smtp });
    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.office365.com',
      port: 587,
      secure: false,
      auth: { user: 'no-reply@shared-flow.com', pass: 'secret' },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    });
  });

  it('omits auth when no user is configured (open relay / local catcher)', () => {
    buildService({
      transport: 'smtp',
      smtp: { ...smtp, user: '', password: '' },
    });
    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ auth: undefined }),
    );
  });

  it('sends with the configured From and Reply-To and does not retain the message', async () => {
    const service = buildService({
      transport: 'smtp',
      smtp,
      replyTo: 'support@shared-flow.com',
    });

    const sent = await service.send(message);

    expect(sendMail).toHaveBeenCalledWith({
      from: FROM,
      to: 'athlete@example.com',
      subject: 'Confirm your RepBreak email',
      text: 'plain',
      html: '<p>html</p>',
      replyTo: 'support@shared-flow.com',
    });
    expect(sent.messageId).toBe('<abc@smtp.example>');
    expect(sent.from).toBe(FROM);
    expect(service.recentMessages()).toEqual([]);
  });

  it('verifies the connection at startup and survives a failure', async () => {
    const service = buildService({ transport: 'smtp', smtp });
    verify.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const error = jest
      .spyOn((service as any).logger, 'error')
      .mockImplementation(() => undefined);
    await expect(service.onModuleInit()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('ECONNREFUSED'));
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('smtp.office365.com:587'),
    );
  });

  it('propagates a send failure to the caller', async () => {
    const service = buildService({ transport: 'smtp', smtp });
    sendMail.mockRejectedValueOnce(new Error('550 relay denied'));
    await expect(service.send(message)).rejects.toThrow('550 relay denied');
  });
});

describe('MailService (smtp transport via SMTP_URL, shared with the trader API)', () => {
  // Percent-encoded form; nodemailer also accepts a raw "@" in the user name.
  const url =
    'smtp://no-reply%40shared-flow.com:s3cret%3Apass@smtp.office365.com:587';
  const smtp = {
    url,
    // Stale discrete values that must be ignored once a URL is present.
    host: 'wrong.example',
    port: 25,
    secure: true,
    user: 'wrong-user',
    password: 'wrong-password',
  };

  it('hands nodemailer the URL plus the timeouts and nothing from SMTP_*', () => {
    buildService({ transport: 'smtp', smtp });
    expect(createTransport).toHaveBeenCalledTimes(1);
    expect(createTransport).toHaveBeenCalledWith({
      url,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    });
  });

  it('logs the parsed target at startup without the password', async () => {
    const service = buildService({ transport: 'smtp', smtp });
    const log = jest
      .spyOn((service as any).logger, 'log')
      .mockImplementation(() => undefined);
    await service.onModuleInit();
    const lines = log.mock.calls.map((call) => String(call[0])).join('\n');
    expect(lines).toContain('SMTP ready at smtp.office365.com:587');
    expect(lines).toContain('user no-reply@shared-flow.com');
    expect(lines).toContain('from SMTP_URL');
    expect(lines).toContain(`From: ${FROM}`);
    expect(lines).not.toContain('s3cret');
    expect(lines).not.toContain('wrong.example');
  });

  it('still delivers through the transport like any other smtp setup', async () => {
    const service = buildService({ transport: 'smtp', smtp });
    const sent = await service.send(message);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: FROM, to: 'athlete@example.com' }),
    );
    expect(sent.messageId).toBe('<abc@smtp.example>');
    expect(service.transport).toBe('smtp');
  });
});

describe('describeSmtpTarget', () => {
  const base = {
    url: null,
    host: '',
    port: 587,
    secure: false,
    user: '',
    password: '',
  };

  it('describes a raw-@ user name URL, decoding the user and hiding the password', () => {
    const text = describeSmtpTarget({
      ...base,
      url: 'smtp://no-reply@shared-flow.com:hunter2@smtp.office365.com:587',
    });
    expect(text).toBe(
      'smtp.office365.com:587 (STARTTLS/plain, user no-reply@shared-flow.com, from SMTP_URL)',
    );
  });

  it('fills in the implicit port for smtps and smtp URLs', () => {
    expect(
      describeSmtpTarget({ ...base, url: 'smtps://u:p@mail.example.com' }),
    ).toBe('mail.example.com:465 (TLS, user u, from SMTP_URL)');
    expect(describeSmtpTarget({ ...base, url: 'smtp://127.0.0.1' })).toBe(
      '127.0.0.1:587 (STARTTLS/plain, no auth, from SMTP_URL)',
    );
  });

  it('never throws on an unparseable or host-less URL', () => {
    for (const url of ['smtp://', 'smtp://:587', 'not a url']) {
      expect(describeSmtpTarget({ ...base, url })).toContain('not parseable');
    }
    // A strange but parseable user name is shown as-is rather than rejected.
    expect(describeSmtpTarget({ ...base, url: 'smtp://%zz@host' })).toBe(
      'host:587 (STARTTLS/plain, user %zz, from SMTP_URL)',
    );
  });

  it('describes the discrete settings', () => {
    expect(
      describeSmtpTarget({
        ...base,
        host: 'localhost',
        port: 2525,
        user: 'tester',
      }),
    ).toBe('localhost:2525 (STARTTLS/plain, user tester)');
  });
});
