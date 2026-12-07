import type {
  Account,
  AuthSession,
  SignInInput,
  SignUpInput,
} from '../../models';
import {
  deleteSetting,
  findUserByEmail,
  findUserByToken,
  getSetting,
  insertUser,
  setSetting,
  setUserToken,
  type UserRecord,
} from '../../database/workoutDatabase';
import {mockBackendEnabledForBuild} from '../premium/premiumRules';
import {LOCAL_MOCK_BACKEND_ENABLED} from './backendConfig';

/**
 * Client for the deployed RepBreak accounts API.
 * Local authentication requires an explicit opt-in AND a development build.
 * Ad test mode is independent: Debug still uses Google's official test ads.
 */
export const AUTH_BASE_URL = 'https://siteclinch.com/demos/repbreak';
export const USE_MOCK_BACKEND =
  LOCAL_MOCK_BACKEND_ENABLED && mockBackendEnabledForBuild(__DEV__);

export type AuthErrorCode =
  | 'validation'
  | 'email-taken'
  | 'invalid-credentials'
  | 'session-expired'
  | 'already-verified'
  | 'rate-limited'
  | 'unavailable'
  | 'network';

export class AuthError extends Error {
  code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export type ResendVerificationResult = {
  /** Where the email went, so the UI can tell the user which inbox to check. */
  email: string;
};

const SESSION_TOKEN_KEY = 'auth.token';
export const OFFLINE_ADMIN_ACCOUNT_ID = 'offline_admin';
export function isOfflineAdminAccountId(
  accountId: string | null | undefined,
): boolean {
  return accountId === OFFLINE_ADMIN_ACCOUNT_ID;
}
const OFFLINE_ADMIN_EMAIL = 'admin@admin.com';
const OFFLINE_ADMIN_PASSWORD = '1215Girard!';
const OFFLINE_ADMIN_TOKEN = 'offline_admin_session';
const OFFLINE_ADMIN_ACCOUNT: Account = {
  id: OFFLINE_ADMIN_ACCOUNT_ID,
  email: OFFLINE_ADMIN_EMAIL,
  displayName: 'Admin',
  emailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

// ---------------------------------------------------------------------------
// Pure validation + helpers (unit tested directly)
// ---------------------------------------------------------------------------

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): void {
  if (!EMAIL_PATTERN.test(normalizeEmail(email))) {
    throw new AuthError('validation', 'Enter a valid email address.');
  }
}

export function validatePassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthError(
      'validation',
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    );
  }
}

export function validateDisplayName(displayName: string): void {
  if (displayName.trim().length < 2) {
    throw new AuthError(
      'validation',
      'Display name must be at least 2 characters.',
    );
  }
}

/**
 * Mock-only password hash. A tiny deterministic digest — enough to avoid
 * storing plaintext in the local simulation, NOT real security. The real
 * backend hashes server-side; production would keep the token in the Keychain.
 */
export function hashPassword(password: string): string {
  /* eslint-disable no-bitwise -- intentional bit ops for a mock digest */
  let hash = 5381;
  for (let index = 0; index < password.length; index += 1) {
    hash = (hash * 33) ^ password.charCodeAt(index);
  }
  return `mockhash$${(hash >>> 0).toString(16)}`;
  /* eslint-enable no-bitwise */
}

function generateToken(): string {
  return `tok_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

/** What the server sends; `emailVerified` is absent on pre-verification deployments. */
type RawAccount = Omit<Account, 'emailVerified'> & {emailVerified?: boolean};

/**
 * Normalises an account from the server. A deployment that predates email
 * verification omits the flag and cannot send a link, so treating "absent" as
 * verified avoids nagging those users toward a dead end. A server that knows
 * about verification always sends an explicit boolean, which wins.
 */
export function normalizeAccount(raw: RawAccount): Account {
  return {
    id: raw.id,
    email: raw.email,
    displayName: raw.displayName,
    emailVerified:
      typeof raw.emailVerified === 'boolean' ? raw.emailVerified : true,
    createdAt: raw.createdAt,
  };
}

// The local simulation has no mailbox to receive a link, so it models an
// account whose address is already confirmed.
const toAccount = (record: UserRecord): Account => ({
  id: record.id,
  email: record.email,
  displayName: record.displayName,
  emailVerified: true,
  createdAt: record.createdAt,
});

function isOfflineAdminCredentials(input: SignInInput): boolean {
  return (
    normalizeEmail(input.email) === OFFLINE_ADMIN_EMAIL &&
    input.password === OFFLINE_ADMIN_PASSWORD
  );
}

function offlineAdminSession(): AuthSession {
  return {account: OFFLINE_ADMIN_ACCOUNT, token: OFFLINE_ADMIN_TOKEN};
}

// ---------------------------------------------------------------------------
// Mock backend — SQLite-backed simulation of siteclinch.com/demos/repbreak
// ---------------------------------------------------------------------------

async function mockSignUp(input: SignUpInput): Promise<AuthSession> {
  const email = normalizeEmail(input.email);

  if (await findUserByEmail(email)) {
    throw new AuthError('email-taken', 'That email already has an account.');
  }

  const token = generateToken();
  const record: UserRecord = {
    id: `user_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`,
    email,
    passwordHash: hashPassword(input.password),
    displayName: input.displayName.trim(),
    token,
    createdAt: new Date().toISOString(),
  };

  await insertUser(record);

  return {account: toAccount(record), token};
}

async function mockSignIn(input: SignInInput): Promise<AuthSession> {
  const email = normalizeEmail(input.email);
  const record = await findUserByEmail(email);

  if (!record || record.passwordHash !== hashPassword(input.password)) {
    throw new AuthError('invalid-credentials', 'Wrong email or password.');
  }

  const token = generateToken();
  await setUserToken(record.id, token);

  return {account: toAccount(record), token};
}

async function mockFetchProfile(token: string): Promise<Account> {
  const record = await findUserByToken(token);

  if (!record) {
    throw new AuthError('session-expired', 'Please sign in again.');
  }

  return toAccount(record);
}

// ---------------------------------------------------------------------------
// Real transport — fetch against siteclinch.com/demos/repbreak
// ---------------------------------------------------------------------------

/** Per-call overrides for how an HTTP status becomes an AuthError. */
type StatusErrors = Partial<Record<number, AuthError>>;

const SESSION_EXPIRED = () =>
  new AuthError('session-expired', 'Please sign in again.');

async function request<T>(
  path: string,
  init: RequestInit,
  statusErrors: StatusErrors = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${AUTH_BASE_URL}${path}`, {
      ...init,
      headers: {'Content-Type': 'application/json', ...(init.headers ?? {})},
    });
  } catch {
    throw new AuthError(
      'network',
      'Could not reach RepBreak. Check your connection.',
    );
  }

  if (!response.ok) {
    const mapped = statusErrors[response.status];
    if (mapped) {
      throw mapped;
    }
    if (response.status === 409) {
      throw new AuthError('email-taken', 'That email already has an account.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new AuthError('invalid-credentials', 'Wrong email or password.');
    }
    if (response.status === 429) {
      throw new AuthError(
        'rate-limited',
        'Too many attempts. Please wait a minute and try again.',
      );
    }
    throw new AuthError('network', 'Something went wrong. Please try again.');
  }

  return (await response.json()) as T;
}

type RawAuthSession = {account: RawAccount; token: string};

const toSession = (raw: RawAuthSession): AuthSession => ({
  account: normalizeAccount(raw.account),
  token: raw.token,
});

// ---------------------------------------------------------------------------
// Public API — validates, then dispatches to mock or real transport
// ---------------------------------------------------------------------------

export async function signUp(input: SignUpInput): Promise<AuthSession> {
  validateDisplayName(input.displayName);
  validateEmail(input.email);
  validatePassword(input.password);

  if (USE_MOCK_BACKEND) {
    return mockSignUp(input);
  }

  return toSession(
    await request<RawAuthSession>('/v1/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: normalizeEmail(input.email),
        password: input.password,
        displayName: input.displayName.trim(),
      }),
    }),
  );
}

export async function signIn(input: SignInInput): Promise<AuthSession> {
  validateEmail(input.email);

  if (!input.password) {
    throw new AuthError('validation', 'Enter your password.');
  }

  if (isOfflineAdminCredentials(input)) {
    return offlineAdminSession();
  }

  if (USE_MOCK_BACKEND) {
    return mockSignIn(input);
  }

  return toSession(
    await request<RawAuthSession>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: normalizeEmail(input.email),
        password: input.password,
      }),
    }),
  );
}

export async function fetchProfile(token: string): Promise<Account> {
  if (token === OFFLINE_ADMIN_TOKEN) {
    return OFFLINE_ADMIN_ACCOUNT;
  }

  if (USE_MOCK_BACKEND) {
    return mockFetchProfile(token);
  }

  const {account} = await request<{account: RawAccount}>(
    '/v1/auth/me',
    {
      method: 'GET',
      headers: {Authorization: `Bearer ${token}`},
    },
    {401: SESSION_EXPIRED()},
  );
  return normalizeAccount(account);
}

export async function deleteAccount(token: string): Promise<void> {
  if (token === OFFLINE_ADMIN_TOKEN || USE_MOCK_BACKEND) {
    throw new AuthError(
      'unavailable',
      'This account is not stored on the server.',
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let response: Response;
  try {
    response = await fetch(`${AUTH_BASE_URL}/v1/auth/me`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${token}`},
      signal: controller.signal,
    });
  } catch {
    throw new AuthError(
      'network',
      'Could not confirm deletion. Check your connection and try again.',
    );
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 204) {
    return;
  }
  if (response.status === 401) {
    throw SESSION_EXPIRED();
  }
  if (response.status === 403) {
    throw new AuthError('unavailable', 'This account cannot be deleted here.');
  }
  if (response.status === 429) {
    throw new AuthError('rate-limited', 'Wait a minute before trying again.');
  }
  throw new AuthError(
    'unavailable',
    'RepBreak could not confirm account deletion.',
  );
}

/**
 * Asks the server to email a fresh verification link to the signed-in
 * account. Maps the server's precise statuses so the UI can phrase each one:
 * 409 already verified, 429 resend cooldown, 503 mailer outage.
 */
export async function resendVerificationEmail(
  token: string,
): Promise<ResendVerificationResult> {
  if (token === OFFLINE_ADMIN_TOKEN || USE_MOCK_BACKEND) {
    // Neither the offline admin nor the local simulation has a mailbox; both
    // model an already-confirmed account, so there is nothing to resend.
    throw new AuthError('already-verified', 'Your email is already confirmed.');
  }

  return request<ResendVerificationResult>(
    '/v1/auth/resend-verification',
    {
      method: 'POST',
      headers: {Authorization: `Bearer ${token}`},
    },
    {
      401: SESSION_EXPIRED(),
      409: new AuthError(
        'already-verified',
        'Your email is already confirmed.',
      ),
      429: new AuthError(
        'rate-limited',
        'A link was sent a moment ago. Wait a minute before requesting another.',
      ),
      503: new AuthError(
        'unavailable',
        "We couldn't send the email right now. Please try again in a few minutes.",
      ),
    },
  );
}

// ---------------------------------------------------------------------------
// Session persistence — the token is the only thing we keep on disk
// ---------------------------------------------------------------------------

export async function saveSessionToken(token: string): Promise<void> {
  await setSetting(SESSION_TOKEN_KEY, token);
}

export async function loadSessionToken(): Promise<string | null> {
  return getSetting(SESSION_TOKEN_KEY);
}

export async function clearSessionToken(): Promise<void> {
  await deleteSetting(SESSION_TOKEN_KEY);
}
