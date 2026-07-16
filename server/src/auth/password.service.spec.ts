import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('hashes to a bcrypt digest, never plaintext', async () => {
    const hash = await service.hash('strongpassword');
    expect(hash).not.toBe('strongpassword');
    expect(hash.startsWith('$2')).toBe(true);
  });

  it('verifies a correct password', async () => {
    const hash = await service.hash('strongpassword');
    await expect(service.compare('strongpassword', hash)).resolves.toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await service.hash('strongpassword');
    await expect(service.compare('wrongpassword', hash)).resolves.toBe(false);
  });

  it('produces a distinct salt per hash', async () => {
    const a = await service.hash('samepassword');
    const b = await service.hash('samepassword');
    expect(a).not.toBe(b);
  });
});
