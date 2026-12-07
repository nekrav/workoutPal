const mockSettings = new Map<string, string>();
let mockToken: string | null = 'token';
jest.mock('../src/database/workoutDatabase', () => ({
  getSetting: async (k: string) => mockSettings.get(k) ?? null,
  setSetting: async (k: string, v: string) => {
    mockSettings.set(k, v);
  },
  deleteSetting: async (k: string) => {
    mockSettings.delete(k);
  },
}));
jest.mock('../src/services/api/authApi', () => ({
  AUTH_BASE_URL: 'https://example.test',
  USE_MOCK_BACKEND: false,
  loadSessionToken: async () => mockToken,
}));
import {
  buildWorkoutSyncPayload,
  syncWorkoutData,
  flushPendingWorkoutSync,
} from '../src/services/api/syncApi';
const payload = () =>
  buildWorkoutSyncPayload({
    account: {
      id: 'u',
      email: 'u@example.com',
      displayName: 'User',
      emailVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
    dailyGoal: 3,
    onboardingAssessment: null,
    dayActivity: [],
    recentSessions: [],
    dailyPlans: [],
  });
const originalFetch = globalThis.fetch;
beforeEach(() => {
  mockSettings.clear();
  mockToken = 'token';
  globalThis.fetch = jest.fn();
});
afterAll(() => {
  globalThis.fetch = originalFetch;
});
it('does not call an HTML/empty 200 response a successful sync', async () => {
  jest
    .mocked(fetch)
    .mockResolvedValue({ok: true, json: async () => ({})} as Response);
  await expect(syncWorkoutData(payload())).resolves.toMatchObject({
    status: 'queued',
  });
  expect(mockSettings.has('sync.pendingPayload.u')).toBe(true);
});
it('persists before sending, retries the same snapshot and clears only after acknowledgment', async () => {
  const p = payload();
  let persisted: string | undefined;
  jest.mocked(fetch).mockImplementation(async () => {
    persisted = mockSettings.get('sync.pendingPayload.u');
    throw new Error('offline');
  });
  await expect(syncWorkoutData(p)).resolves.toMatchObject({status: 'queued'});
  expect(JSON.parse(persisted!)).toEqual(p);
  jest.mocked(fetch).mockResolvedValue({
    ok: true,
    json: async () => ({status: 'synced', syncedAt: '2026-01-01T00:00:00Z'}),
  } as Response);
  await expect(flushPendingWorkoutSync('u')).resolves.toMatchObject({
    status: 'synced',
  });
  expect(
    JSON.parse(jest.mocked(fetch).mock.calls[1][1]!.body as string).generatedAt,
  ).toBe(p.generatedAt);
  expect(mockSettings.has('sync.pendingPayload.u')).toBe(false);
});
