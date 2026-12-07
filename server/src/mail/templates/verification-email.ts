export interface VerificationEmailInput {
  displayName: string;
  verifyUrl: string;
  ttlHours: number;
}

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

/** Minimal HTML escaping for user-supplied strings interpolated into markup. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const formatHours = (hours: number): string =>
  hours === 1 ? '1 hour' : `${hours} hours`;

/**
 * The "confirm your email" message. Pure: easy to unit-test and to preview.
 * Both a plain-text and an HTML part are produced so every client renders it,
 * and the raw link is printed in full so it survives clients that strip
 * anchors. The display name is escaped — it is user input.
 */
export function buildVerificationEmail(
  input: VerificationEmailInput,
): EmailContent {
  const name = input.displayName.trim() || 'there';
  const ttl = formatHours(input.ttlHours);
  const subject = 'Confirm your RepBreak email';

  const text = [
    `Hi ${name},`,
    '',
    'Confirm your email address to appear on the RepBreak leaderboards:',
    '',
    input.verifyUrl,
    '',
    `This link expires in ${ttl}. Your account already works without it — ` +
      'confirming only unlocks your public rank.',
    '',
    'If you did not create a RepBreak account, you can ignore this email; ' +
      'nothing else will happen.',
    '',
    '— RepBreak',
  ].join('\n');

  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(input.verifyUrl);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1b2130;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;">
          <tr>
            <td style="font-size:22px;font-weight:700;color:#4f46e5;padding-bottom:16px;">💪 RepBreak</td>
          </tr>
          <tr>
            <td style="font-size:16px;line-height:1.5;padding-bottom:16px;">Hi ${safeName},</td>
          </tr>
          <tr>
            <td style="font-size:16px;line-height:1.5;padding-bottom:24px;">Confirm your email address to appear on the RepBreak leaderboards.</td>
          </tr>
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <a href="${safeUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:10px;">Confirm email</a>
            </td>
          </tr>
          <tr>
            <td style="font-size:13px;line-height:1.5;color:#6b7280;padding-bottom:16px;">If the button does not work, paste this link into your browser:<br /><a href="${safeUrl}" style="color:#4f46e5;word-break:break-all;">${safeUrl}</a></td>
          </tr>
          <tr>
            <td style="font-size:13px;line-height:1.5;color:#6b7280;">This link expires in ${ttl}. Your account already works without it — confirming only unlocks your public rank. If you did not create a RepBreak account, you can ignore this email; nothing else will happen.</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
