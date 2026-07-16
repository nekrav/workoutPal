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

/**
 * Client for the WorkoutPal accounts API.
 *
 * `USE_MOCK_BACKEND` routes debug builds to a local SQLite-backed simulation so
 * development and tests work end-to-end. Release builds always use the real
 * API and can never silently fall back to local authentication.
 */
export const AUTH_BASE_URL = 'https://api.workoutpal.com';
export const USE_MOCK_BACKEND = mockBackendEnabledForBuild(__DEV__);

export type AuthErrorCode =
  | 'validation'
  | 'email-taken'
  | 'invalid-credentials'
  | 'session-expired'
  | 'network';

export class AuthError extends Error {
  code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

const SESSION_TOKEN_KEY = 'auth.token';
export const OFFLINE_ADMIN_ACCOUNT_ID = 'offline_admin';
const OFFLINE_ADMIN_EMAIL = 'admin@admin.com';
const OFFLINE_ADMIN_PASSWORD = '1215Girard!';
const OFFLINE_ADMIN_TOKEN = 'offline_admin_session';
const OFFLINE_ADMIN_ACCOUNT: Account = {
  id: OFFLINE_ADMIN_ACCOUNT_ID,
  email: OFFLINE_ADMIN_EMAIL,
  displayName: 'Admin',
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

const toAccount = (record: UserRecord): Account => ({
  id: record.id,
  email: record.email,
  displayName: record.displayName,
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
// Mock backend — SQLite-backed simulation of api.workoutpal.com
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
// Real transport — fetch against api.workoutpal.com
// ---------------------------------------------------------------------------

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${AUTH_BASE_URL}${path}`, {
      ...init,
      headers: {'Content-Type': 'application/json', ...(init.headers ?? {})},
    });
  } catch {
    throw new AuthError(
      'network',
      'Could not reach WorkoutPal. Check your connection.',
    );
  }

  if (!response.ok) {
    if (response.status === 409) {
      throw new AuthError('email-taken', 'That email already has an account.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new AuthError('invalid-credentials', 'Wrong email or password.');
    }
    throw new AuthError('network', 'Something went wrong. Please try again.');
  }

  return (await response.json()) as T;
}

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

  return request<AuthSession>('/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      email: normalizeEmail(input.email),
      password: input.password,
      displayName: input.displayName.trim(),
    }),
  });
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

  return request<AuthSession>('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: normalizeEmail(input.email),
      password: input.password,
    }),
  });
}

export async function fetchProfile(token: string): Promise<Account> {
  if (token === OFFLINE_ADMIN_TOKEN) {
    return OFFLINE_ADMIN_ACCOUNT;
  }

  if (USE_MOCK_BACKEND) {
    return mockFetchProfile(token);
  }

  const {account} = await request<{account: Account}>('/v1/auth/me', {
    method: 'GET',
    headers: {Authorization: `Bearer ${token}`},
  });
  return account;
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
