import { parseWorkoutSync } from './sync.schema';

export const snapshot = () => ({
  schemaVersion: 1,
  generatedAt: '2026-01-02T12:00:00.000Z',
  account: {
    id: 'athlete',
    email: 'athlete@example.com',
    displayName: 'Athlete',
  },
  profile: { dailyGoal: 3, onboardingAssessment: null },
  progress: {
    dayActivity: [],
    recentSessions: [],
    exerciseMastery: [],
    recoveryCheckIns: [],
  },
  plans: [
    {
      id: 'plan',
      dateKey: '2026-01-02',
      label: 'Chest',
      startTime: '09:00',
      endTime: '17:00',
      reminderIntervalMinutes: 60,
      recurrence: 'daily',
      notificationSound: 'silent',
      enabled: true,
      exercises: [
        { exerciseId: 'push-up', durationSeconds: 60, sets: 2, order: 0 },
      ],
      createdAt: '2026-01-01T12:00:00.000Z',
      updatedAt: '2026-01-01T12:00:00.000Z',
    },
  ],
});

describe('mobile sync contract', () => {
  it('preserves current daily plan settings and accepts legacy optional fields', () => {
    expect(parseWorkoutSync(snapshot()).plans[0]).toMatchObject({
      recurrence: 'daily',
      notificationSound: 'silent',
      exercises: [{ sets: 2 }],
    });
    const old = snapshot();
    delete (old.plans[0] as any).recurrence;
    delete (old.plans[0] as any).notificationSound;
    expect(parseWorkoutSync(old).plans[0].id).toBe('plan');
  });
  it('rejects invalid nested data, dates, and mass-assigned roles', () => {
    const bad = snapshot();
    bad.plans[0].exercises[0].durationSeconds = -1;
    expect(() => parseWorkoutSync(bad)).toThrow();
    expect(() =>
      parseWorkoutSync({
        ...snapshot(),
        account: { ...snapshot().account, role: 'admin' },
      }),
    ).toThrow();
    const date = snapshot();
    date.plans[0].dateKey = '2026-02-31';
    expect(() => parseWorkoutSync(date)).toThrow();
  });
});
