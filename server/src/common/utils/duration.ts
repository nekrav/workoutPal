/**
 * Parses a short duration string (e.g. "30d", "8h", "15m", "3600s", or a plain
 * number of seconds) into milliseconds. Used to align an auth cookie's lifetime
 * with its JWT's expiry.
 */
export function parseDurationMs(
  value: string,
  fallbackMs = 8 * 3600 * 1000,
): number {
  const match = /^(\d+)\s*(s|m|h|d)?$/.exec(value.trim());
  if (!match) {
    return fallbackMs;
  }
  const amount = parseInt(match[1], 10);
  const unit = match[2] ?? 's';
  const unitMs: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * unitMs[unit];
}
