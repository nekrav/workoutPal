/**
 * @format
 */

jest.mock('../src/services/api/backendConfig', () => ({
  LOCAL_MOCK_BACKEND_ENABLED: true,
}));

const mockSettings = new Map<string, string>();

jest.mock('../src/database/workoutDatabase', () => ({
  getSetting: jest.fn(async (key: string) => mockSettings.get(key) ?? null),
  setSetting: jest.fn(async (key: string, value: string) => {
    mockSettings.set(key, value);
  }),
  deleteSetting: jest.fn(async (key: string) => {
    mockSettings.delete(key);
  }),
}));

import {
  buildWorkoutSyncPayload,
  flushPendingWorkoutSync,
  getMockRemoteWorkoutSnapshot,
  getWorkoutSyncStatus,
  syncWorkoutData,
} from '../src/services/api/syncApi';

const account = {
  id: 'user_1',
  email: 'alex@example.com',
  displayName: 'Alex',
  emailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const completedSession = {
  id: 'session_1',
  exerciseId: 'push-up',
  exerciseName: 'Push Up',
  plannedSeconds: 180,
  actualSeconds: 180,
  xp: 20,
  score: 30,
  status: 'completed' as const,
  startedAt: '2026-07-10T09:00:00.000Z',
  completedAt: '2026-07-10T09:03:00.000Z',
  logDate: '2026-07-10',
};

const dailyPlan = {
  id: 'plan_1',
  dateKey: '2026-07-10',
  label: 'Upper strength',
  startTime: '09:00',
  endTime: '17:00',
  reminderIntervalMinutes: 120,
  enabled: true,
  exercises: [{exerciseId: 'push-up', durationSeconds: 180, order: 0}],
  createdAt: '2026-07-09T00:00:00.000Z',
  updatedAt: '2026-07-09T00:00:00.000Z',
};

beforeEach(() => {
  mockSettings.clear();
});

describe('workout sync foundation', () => {
  it('gives successive local snapshots distinct ordered timestamps', () => {
    const input = {
      account,
      dailyGoal: 3,
      onboardingAssessment: null,
      dayActivity: [],
      recentSessions: [],
      dailyPlans: [],
    };
    const now = jest
      .spyOn(Date, 'now')
      .mockReturnValue(Date.parse('2026-10-20T12:00:00Z'));
    try {
      const first = buildWorkoutSyncPayload(input);
      const second = buildWorkoutSyncPayload(input);
      expect(Date.parse(second.generatedAt)).toBeGreaterThan(
        Date.parse(first.generatedAt),
      );
    } finally {
      now.mockRestore();
    }
  });
  it('includes preferences, reminder lists and the exercise catalogue', () => {
    const payload = buildWorkoutSyncPayload({
      account,
      dailyGoal: 3,
      onboardingAssessment: null,
      dayActivity: [],
      recentSessions: [],
      dailyPlans: [],
      themeMode: 'dark',
      weeklyMuscleFocus: [{weekStart: '2026-07-06', muscleGroups: ['chest']}],
      reminders: [],
      exercises: [],
    });
    expect(payload.profile.themeMode).toBe('dark');
    expect(payload.profile.weeklyMuscleFocus).toEqual([
      {weekStart: '2026-07-06', muscleGroups: ['chest']},
    ]);
    expect(payload.reminders).toEqual([]);
    expect(payload.exercises).toEqual([]);
  });
  it('never flushes another account’s queued payload', async () => {
    const payload = buildWorkoutSyncPayload({
      account,
      dailyGoal: 3,
      onboardingAssessment: null,
      dayActivity: [],
      recentSessions: [],
      dailyPlans: [],
    });
    await syncWorkoutData(payload);
    mockSettings.set('auth.token', 'tok_other');
    await expect(flushPendingWorkoutSync('other_user')).resolves.toBeNull();
    expect(mockSettings.get('sync.pendingPayload.user_1')).toBeDefined();
  });
  it('builds a deterministic payload for profile, progress, and plans', () => {
    const payload = buildWorkoutSyncPayload({
      account,
      dailyGoal: 3,
      onboardingAssessment: null,
      dayActivity: [
        {
          logDate: '2026-07-11',
          completedCount: 1,
          xp: 5,
          score: 10,
          activeSeconds: 60,
        },
        {
          logDate: '2026-07-10',
          completedCount: 2,
          xp: 20,
          score: 30,
          activeSeconds: 180,
        },
      ],
      recentSessions: [completedSession],
      dailyPlans: [dailyPlan],
      generatedAt: '2026-07-12T00:00:00.000Z',
    });

    expect(payload).toMatchObject({
      schemaVersion: 1,
      generatedAt: '2026-07-12T00:00:00.000Z',
      account: {id: 'user_1', email: 'alex@example.com', displayName: 'Alex'},
      profile: {dailyGoal: 3, onboardingAssessment: null},
    });
    expect(payload.progress.dayActivity.map(day => day.logDate)).toEqual([
      '2026-07-10',
      '2026-07-11',
    ]);
    expect(payload.plans[0].label).toBe('Upper strength');
  });

  it('queues locally when signed out so offline mode keeps working', async () => {
    const payload = buildWorkoutSyncPayload({
      account: null,
      dailyGoal: 2,
      onboardingAssessment: null,
      dayActivity: [],
      recentSessions: [],
      dailyPlans: [],
      generatedAt: '2026-07-12T00:00:00.000Z',
    });

    await expect(syncWorkoutData(payload)).resolves.toMatchObject({
      status: 'queued',
      reason: 'Sign in to sync workout progress.',
    });
    await expect(getWorkoutSyncStatus()).resolves.toMatchObject({
      hasPendingPayload: true,
      lastSyncedAt: null,
    });
  });

  it('flushes a pending signed-in payload into the mock remote snapshot', async () => {
    mockSettings.set('auth.token', 'tok_123');
    const payload = buildWorkoutSyncPayload({
      account,
      dailyGoal: 4,
      onboardingAssessment: null,
      dayActivity: [],
      recentSessions: [completedSession],
      dailyPlans: [dailyPlan],
      generatedAt: '2026-07-12T00:00:00.000Z',
    });

    await syncWorkoutData(payload);

    const status = await getWorkoutSyncStatus();
    expect(status.hasPendingPayload).toBe(false);
    expect(status.lastError).toBeNull();
    expect(status.lastSyncedAt).toEqual(expect.any(String));
    await expect(getMockRemoteWorkoutSnapshot()).resolves.toMatchObject({
      account: {id: 'user_1'},
      profile: {dailyGoal: 4},
    });
  });

  it('returns null when there is no pending payload to flush', async () => {
    await expect(flushPendingWorkoutSync()).resolves.toBeNull();
  });
});
