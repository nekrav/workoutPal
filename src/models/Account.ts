/**
 * A RepBreak account. Optional — the whole app works signed-out. An account
 * exists so progress can sync across devices and appear on leaderboards.
 * Secrets (password hash, token) never live on this type; it is the safe,
 * UI-facing shape.
 */
export type Account = {
  id: string;
  email: string;
  displayName: string;
  /**
   * True once the owner opened the verification link we emailed. Nothing else
   * waits on it: an unverified account signs in, syncs and earns points, but
   * stays off the public leaderboards until this flips.
   */
  emailVerified: boolean;
  createdAt: string;
};

export type AuthSession = {
  account: Account;
  token: string;
};

export type SignUpInput = {
  email: string;
  password: string;
  displayName: string;
};

export type SignInInput = {
  email: string;
  password: string;
};
