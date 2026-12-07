import { buildVerificationEmail, escapeHtml } from './verification-email';

describe('verification email template', () => {
  const url =
    'https://siteclinch.com/demos/repbreak/v1/auth/verify-email?token=abc_DEF-123';

  it('puts the link in both parts and names the subject clearly', () => {
    const mail = buildVerificationEmail({
      displayName: 'Desk Athlete',
      verifyUrl: url,
      ttlHours: 24,
    });
    expect(mail.subject).toBe('Confirm your RepBreak email');
    expect(mail.text).toContain(url);
    expect(mail.text).toContain('Hi Desk Athlete,');
    expect(mail.text).toContain('24 hours');
    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.html).toContain('Hi Desk Athlete,');
  });

  it('escapes the display name in the HTML part', () => {
    const mail = buildVerificationEmail({
      displayName: '<img src=x onerror=alert(1)> & "Co"',
      verifyUrl: url,
      ttlHours: 1,
    });
    expect(mail.html).not.toContain('<img');
    expect(mail.html).toContain(
      '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;Co&quot;',
    );
    expect(mail.text).toContain('1 hour.');
  });

  it('falls back to a neutral greeting for a blank name', () => {
    const mail = buildVerificationEmail({
      displayName: '   ',
      verifyUrl: url,
      ttlHours: 24,
    });
    expect(mail.text).toContain('Hi there,');
  });

  it('escapeHtml covers the five significant characters', () => {
    expect(escapeHtml(`<>&"'`)).toBe('&lt;&gt;&amp;&quot;&#39;');
  });
});
