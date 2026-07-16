/**
 * @format
 */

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
