/**
 * @format
 *
 * The real HTTP transport of authApi against the server contract, with fetch
 * stubbed. Complements auth.test.ts, which exercises the local mock backend.
 */

jest.mock('../src/services/api/backendConfig', () => ({
  LOCAL_MOCK_BACKEND_ENABLED: false,
}));

jest.mock('../src/database/workoutDatabase', () => ({
  insertUser: jest.fn(),
  findUserByEmail: jest.fn(),
  findUserByToken: jest.fn(),
  setUserToken: jest.fn(),
  getSetting: jest.fn(async () => null),
  setSetting: jest.fn(),
  deleteSetting: jest.fn(),
}));

import {
  AUTH_BASE_URL,
  deleteAccount,
  fetchProfile,
  resendVerificationEmail,
  signIn,
  signUp,
} from '../src/services/api/authApi';

type StubResponse = {status: number; body?: unknown};

const fetchMock = jest.fn();

function respond({status, body = {}}: StubResponse) {
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

const serverAccount = {
  id: 'user_abc',
  email: 'alex@example.com',
  displayName: 'Alex',
  emailVerified: false,
  createdAt: '2026-10-26T12:00:00.000Z',
};

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as any).fetch = fetchMock;
});

describe('sign up over HTTP', () => {
  it('posts the normalized payload and keeps emailVerified=false from the server', async () => {
    respond({status: 201, body: {account: serverAccount, token: 'jwt.1'}});

    const session = await signUp({
      displayName: '  Alex ',
      email: ' Alex@Example.com ',
      password: 'password123',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${AUTH_BASE_URL}/v1/auth/signup`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      email: 'alex@example.com',
      password: 'password123',
      displayName: 'Alex',
    });
    expect(session.token).toBe('jwt.1');
    expect(session.account.emailVerified).toBe(false);
  });

  it('treats an account without the flag (older server) as verified', async () => {
    const legacy: Partial<typeof serverAccount> = {...serverAccount};
    delete legacy.emailVerified;
    respond({status: 201, body: {account: legacy, token: 'jwt.2'}});

    const session = await signUp({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'password123',
    });
    expect(session.account.emailVerified).toBe(true);
  });

  it('maps 409 to email-taken and 429 to rate-limited', async () => {
    respond({status: 409});
    await expect(
      signUp({displayName: 'Alex', email: 'a@b.co', password: 'password123'}),
    ).rejects.toMatchObject({code: 'email-taken'});

    respond({status: 429});
    await expect(
      signUp({displayName: 'Alex', email: 'a@b.co', password: 'password123'}),
    ).rejects.toMatchObject({code: 'rate-limited'});
  });
});

describe('sign in and profile over HTTP', () => {
  it('maps a 401 on login to invalid-credentials', async () => {
    respond({status: 401});
    await expect(
      signIn({email: 'alex@example.com', password: 'wrong'}),
    ).rejects.toMatchObject({code: 'invalid-credentials'});
  });

  it('sends the bearer token and surfaces emailVerified from /me', async () => {
    respond({
      status: 200,
      body: {account: {...serverAccount, emailVerified: true}},
    });

    const account = await fetchProfile('jwt.3');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${AUTH_BASE_URL}/v1/auth/me`);
    expect(init.headers.Authorization).toBe('Bearer jwt.3');
    expect(account.emailVerified).toBe(true);
  });

  it('maps a 401 on /me to session-expired', async () => {
    respond({status: 401});
    await expect(fetchProfile('jwt.stale')).rejects.toMatchObject({
      code: 'session-expired',
    });
  });

  it('turns a failed connection into a network error', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(fetchProfile('jwt.4')).rejects.toMatchObject({
      code: 'network',
    });
  });
});

describe('delete account over HTTP', () => {
  it('sends only the bearer credential and accepts an empty 204', async () => {
    const json = jest.fn();
    fetchMock.mockResolvedValueOnce({ok: true, status: 204, json});
    await expect(deleteAccount('jwt.delete')).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      `${AUTH_BASE_URL}/v1/auth/me`,
      expect.objectContaining({
        method: 'DELETE',
        headers: {Authorization: 'Bearer jwt.delete'},
      }),
    );
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });

  it('does not treat a stale token or an unexpected success as deletion', async () => {
    respond({status: 401});
    await expect(deleteAccount('jwt.stale')).rejects.toMatchObject({
      code: 'session-expired',
    });
    respond({status: 200});
    await expect(deleteAccount('jwt.delete')).rejects.toMatchObject({
      code: 'unavailable',
    });
  });
});

describe('resend verification over HTTP', () => {
  it('posts with the bearer token and returns the destination email', async () => {
    respond({status: 200, body: {sent: true, email: 'alex@example.com'}});

    await expect(resendVerificationEmail('jwt.5')).resolves.toEqual({
      sent: true,
      email: 'alex@example.com',
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${AUTH_BASE_URL}/v1/auth/resend-verification`);
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer jwt.5');
  });

  it.each([
    [401, 'session-expired'],
    [409, 'already-verified'],
    [429, 'rate-limited'],
    [503, 'unavailable'],
    [500, 'network'],
  ])('maps HTTP %i to %s', async (status, code) => {
    respond({status});
    await expect(resendVerificationEmail('jwt.6')).rejects.toMatchObject({
      code,
    });
  });

  it('never calls the server for the offline admin session', async () => {
    await expect(
      resendVerificationEmail('offline_admin_session'),
    ).rejects.toMatchObject({code: 'already-verified'});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
