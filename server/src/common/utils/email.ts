/** Trims and lowercases an email so lookups and uniqueness are case-insensitive. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
