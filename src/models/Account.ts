/**
 * A WorkoutPal account. Optional — the whole app works signed-out. An account
 * exists so progress can sync across devices and (next feature) appear on
 * leaderboards. Secrets (password hash, token) never live on this type; it is
 * the safe, UI-facing shape.
 */
export type Account = {
  id: string;
  email: string;
  displayName: string;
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
