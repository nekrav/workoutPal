import { randomBytes } from 'crypto';

/**
 * Generates a prefixed, sortable-ish identifier in the same style the mobile
 * app uses (`prefix_<base36 time>_<random>`). Keeping the shape identical means
 * IDs minted here are indistinguishable from ones the app would create, so a
 * record can round-trip between device and server without translation.
 */
export function createId(prefix: string): string {
  const time = Date.now().toString(36);
  const random = randomBytes(6).toString('hex').slice(0, 10);
  return `${prefix}_${time}_${random}`;
}
