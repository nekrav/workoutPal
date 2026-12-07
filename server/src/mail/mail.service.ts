import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { createTransport } from 'nodemailer';
import type { Mail } from 'nodemailer';

import {
  AppConfig,
  MailConfig,
  MailTransport,
  SmtpConfig,
} from '../config/configuration';

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface SentMail extends OutgoingMail {
  from: string;
  replyTo: string | null;
  sentAt: Date;
  /** The provider's message id (SMTP) or a local placeholder (log). */
  messageId: string;
}

/** How many logged messages to keep for `recentMessages()`. */
const RECENT_LIMIT = 50;
/** Keep a wedged SMTP server from holding a sign-up request open for long. */
const SMTP_TIMEOUT_MS = 10_000;
const SMTP_TIMEOUTS = {
  connectionTimeout: SMTP_TIMEOUT_MS,
  greetingTimeout: SMTP_TIMEOUT_MS,
  socketTimeout: SMTP_TIMEOUT_MS,
};

/**
 * nodemailer options for the configured server. With `SMTP_URL` the URL's
 * host, port, TLS mode and credentials take precedence and the discrete
 * fields are not forwarded at all; the timeouts apply either way.
 */
export function smtpTransportOptions(smtp: SmtpConfig) {
  if (smtp.url) {
    return { url: smtp.url, ...SMTP_TIMEOUTS };
  }
  return {
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
    ...SMTP_TIMEOUTS,
  };
}

/**
 * Where mail is going, for the startup log. Never includes the password, which
 * is why `SMTP_URL` is parsed here rather than echoed.
 */
export function describeSmtpTarget(smtp: SmtpConfig): string {
  const mode = (secure: boolean) => (secure ? 'TLS' : 'STARTTLS/plain');
  const who = (user: string) => (user ? `user ${user}` : 'no auth');
  if (!smtp.url) {
    return `${smtp.host}:${smtp.port} (${mode(smtp.secure)}, ${who(smtp.user)})`;
  }
  try {
    const url = new URL(smtp.url);
    if (url.hostname) {
      const secure = url.protocol.toLowerCase() === 'smtps:';
      const port = url.port || (secure ? '465' : '587');
      const user = url.username ? safeDecode(url.username) : '';
      return `${url.hostname}:${port} (${mode(secure)}, ${who(user)}, from SMTP_URL)`;
    }
  } catch {
    // fall through: WHATWG rejected it outright
  }
  return 'SMTP_URL (not parseable as a URL; nodemailer will report the problem)';
}

/**
 * Outbound email with two transports, chosen by `MAIL_TRANSPORT`:
 *
 *  - `smtp`: real delivery through the configured SMTP server (nodemailer),
 *            reached via `SMTP_URL` or the discrete `SMTP_*` settings.
 *  - `log`:  no delivery. Each message is written to the application log and
 *            kept in a short in-memory ring so tests — and a developer tailing
 *            the log — can read the verification link. This is the default and
 *            is loudly flagged at startup when running in production.
 *
 * The From header is always the configured sender; it is never derived from
 * user input.
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger('Mail');
  private readonly settings: MailConfig;
  private readonly isProduction: boolean;
  private readonly transporter: Mail<any, any> | null;
  private readonly recent: SentMail[] = [];

  constructor(config: ConfigService) {
    this.settings = config.get<MailConfig>('mail')!;
    this.isProduction = config.get<AppConfig>('app')!.env === 'production';

    const smtp = this.settings.smtp;
    this.transporter =
      this.settings.transport === 'smtp' && smtp
        ? createTransport(smtpTransportOptions(smtp))
        : null;
  }

  /** Which transport is active — surfaced on `/health`. */
  get transport(): MailTransport {
    return this.settings.transport;
  }

  /** The From header every message carries. */
  get from(): string {
    return this.settings.from;
  }

  async onModuleInit(): Promise<void> {
    if (!this.transporter) {
      const line = `MAIL_TRANSPORT=log — emails are written to this log, not delivered (From: ${this.settings.from}).`;
      if (this.isProduction) {
        this.logger.warn(
          `${line} Set SMTP_URL (or MAIL_TRANSPORT=smtp with SMTP_*) for a real deployment.`,
        );
      } else {
        this.logger.log(line);
      }
      return;
    }

    const target = describeSmtpTarget(this.settings.smtp!);
    try {
      await this.transporter.verify();
      this.logger.log(`SMTP ready at ${target}; From: ${this.settings.from}`);
    } catch (error) {
      // Do not take the API down over a mail outage: sign-up still works and
      // every send will retry the connection. Just make the problem visible.
      this.logger.error(
        `SMTP connection check failed at ${target}: ${describe(error)}. Verification emails will fail until this is fixed.`,
      );
    }
  }

  async send(mail: OutgoingMail): Promise<SentMail> {
    const envelope = {
      from: this.settings.from,
      replyTo: this.settings.replyTo,
      ...mail,
    };

    if (!this.transporter) {
      const sent: SentMail = {
        ...envelope,
        sentAt: new Date(),
        messageId: `log-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`,
      };
      this.remember(sent);
      this.logger.log(
        `[not sent: log transport] To: ${sent.to} | From: ${sent.from} | Subject: ${sent.subject}\n${sent.text}`,
      );
      return sent;
    }

    const info = await this.transporter.sendMail({
      from: envelope.from,
      to: envelope.to,
      subject: envelope.subject,
      text: envelope.text,
      html: envelope.html,
      replyTo: envelope.replyTo ?? undefined,
    });
    const sent: SentMail = {
      ...envelope,
      sentAt: new Date(),
      messageId: String(info?.messageId ?? ''),
    };
    this.logger.log(
      `Sent "${sent.subject}" to ${sent.to} from ${sent.from} (${sent.messageId || 'no message id'})`,
    );
    return sent;
  }

  /**
   * The most recent messages handled by the `log` transport, oldest first.
   * Empty under `smtp`, where the provider holds the record and we avoid
   * keeping raw verification links in memory.
   */
  recentMessages(): readonly SentMail[] {
    return this.recent;
  }

  private remember(sent: SentMail): void {
    this.recent.push(sent);
    if (this.recent.length > RECENT_LIMIT) {
      this.recent.shift();
    }
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
