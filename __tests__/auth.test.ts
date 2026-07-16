/**
 * @format
 */

import type {UserRecord} from '../src/database/workoutDatabase';

// In-memory stand-in for the SQLite user store + mockSettings, so the auth API's
// mock backend can be exercised without a real database.
const mockUsers = new Map<string, UserRecord>();
const mockSettings = new Map<string, string>();

jest.mock('../src/database/workoutDatabase', () => ({
  insertUser: jest.fn(async (record: UserRecord) => {
    if ([...mockUsers.values()].some(u => u.email === record.email)) {
      throw new Error('UNIQUE constraint failed: mockUsers.email');
    }
    mockUsers.set(record.id, {...record});
  }),
  findUserByEmail: jest.fn(async (email: string) => {
    return [...mockUsers.values()].find(u => u.email === email) ?? null;
  }),
  findUserByToken: jest.fn(async (token: string) => {
    return [...mockUsers.values()].find(u => u.token === token) ?? null;
  }),
  setUserToken: jest.fn(async (id: string, token: string | null) => {
    const record = mockUsers.get(id);
    if (record) {
      record.token = token;
    }
  }),
  getSetting: jest.fn(async (key: string) => mockSettings.get(key) ?? null),
  setSetting: jest.fn(async (key: string, value: string) => {
    mockSettings.set(key, value);
  }),
  deleteSetting: jest.fn(async (key: string) => {
    mockSettings.delete(key);
  }),
}));

import {
  AuthError,
  clearSessionToken,
  fetchProfile,
  hashPassword,
  loadSessionToken,
  normalizeEmail,
  saveSessionToken,
  signIn,
  signUp,
  validateEmail,
  validatePassword,
} from '../src/services/api/authApi';

beforeEach(() => {
  mockUsers.clear();
  mockSettings.clear();
});

describe('validation', () => {
  it('normalizes emails', () => {
    expect(normalizeEmail('  Alex@Example.COM ')).toBe('alex@example.com');
  });

  it('rejects malformed emails', () => {
    expect(() => validateEmail('not-an-email')).toThrow(AuthError);
    expect(() => validateEmail('alex@example.com')).not.toThrow();
  });

  it('requires an 8+ character password', () => {
    expect(() => validatePassword('short')).toThrow(AuthError);
    expect(() => validatePassword('longenough')).not.toThrow();
  });

  it('hashes passwords deterministically and never stores plaintext', () => {
    const hash = hashPassword('correct horse');
    expect(hash).toBe(hashPassword('correct horse'));
    expect(hash).not.toContain('correct horse');
    expect(hashPassword('other')).not.toBe(hash);
  });
});

describe('mock auth backend', () => {
  it('signs up a new account and returns a session', async () => {
    const session = await signUp({
      displayName: 'Alex Rivera',
      email: 'Alex@Example.com',
      password: 'password123',
    });

    expect(session.account).toMatchObject({
      displayName: 'Alex Rivera',
      email: 'alex@example.com',
    });
    expect(session.token).toMatch(/^tok_/);
    expect(mockUsers.size).toBe(1);
  });

  it('rejects a duplicate email', async () => {
    await signUp({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'password123',
    });

    await expect(
      signUp({
        displayName: 'Alex Two',
        email: 'alex@example.com',
        password: 'password123',
      }),
    ).rejects.toMatchObject({code: 'email-taken'});
  });

  it('signs in with correct credentials and rotates the token', async () => {
    const created = await signUp({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'password123',
    });

    const session = await signIn({
      email: 'alex@example.com',
      password: 'password123',
    });

    expect(session.account.id).toBe(created.account.id);
    expect(session.token).not.toBe(created.token);
  });

  it('signs in with the offline admin account without a stored mock user', async () => {
    const session = await signIn({
      email: 'ADMIN@ADMIN.COM',
      password: '1215Girard!',
    });

    expect(session.account).toMatchObject({
      id: 'offline_admin',
      email: 'admin@admin.com',
      displayName: 'Admin',
    });
    expect(session.token).toBe('offline_admin_session');
    expect(mockUsers.size).toBe(0);

    await expect(fetchProfile(session.token)).resolves.toMatchObject({
      email: 'admin@admin.com',
    });
  });

  it('rejects a wrong password', async () => {
    await signUp({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'password123',
    });

    await expect(
      signIn({email: 'alex@example.com', password: 'wrongpass1'}),
    ).rejects.toMatchObject({code: 'invalid-credentials'});
  });

  it('rejects sign in for an unknown email', async () => {
    await expect(
      signIn({email: 'ghost@example.com', password: 'password123'}),
    ).rejects.toMatchObject({code: 'invalid-credentials'});
  });

  it('fetches a profile from a valid token and rejects a bad one', async () => {
    const session = await signUp({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'password123',
    });

    const account = await fetchProfile(session.token);
    expect(account.email).toBe('alex@example.com');

    await expect(fetchProfile('tok_bogus')).rejects.toMatchObject({
      code: 'session-expired',
    });
  });
});

describe('session persistence', () => {
  it('saves, loads, and clears the session token', async () => {
    expect(await loadSessionToken()).toBeNull();

    await saveSessionToken('tok_abc');
    expect(await loadSessionToken()).toBe('tok_abc');

    await clearSessionToken();
    expect(await loadSessionToken()).toBeNull();
  });
});
