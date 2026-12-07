/**
 * @format
 */

import type {DailyWorkoutPlan, Exercise} from '../src/models';
import {
  scheduleDailyWorkoutPlans,
  getLatestDisplayedWorkoutRequest,
  subscribeToWorkoutNotificationOpens,
} from '../src/services/notifications';
const mockDisplayed = jest.fn(async () => [] as any[]);
let mockForeground: ((event: any) => void) | undefined;

const mockCreateTriggerNotification = jest.fn<
  Promise<void>,
  [unknown, unknown]
>(async () => undefined);

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    getDisplayedNotifications: () => mockDisplayed(),
    onForegroundEvent: (handler: (event: any) => void) => {
      mockForeground = handler;
      return jest.fn();
    },
    createTriggerNotification: (notification: unknown, trigger: unknown) =>
      mockCreateTriggerNotification(notification, trigger),
  },
  AuthorizationStatus: {AUTHORIZED: 1, PROVISIONAL: 2},
  EventType: {PRESS: 1, DELIVERED: 3},
  TriggerType: {TIMESTAMP: 0},
}));

const exercise: Exercise = {
  id: 'push',
  name: 'Push-Up',
  description: 'Upper-body push.',
  steps: ['Push'],
  durationMinutes: 5,
  muscleGroups: ['chest', 'triceps'],
  equipment: [],
  notes: null,
  createdAt: '2026-07-10T00:00:00.000Z',
  updatedAt: '2026-07-10T00:00:00.000Z',
};

const plan: DailyWorkoutPlan = {
  id: 'plan_1',
  dateKey: '2026-07-10',
  label: 'Morning strength',
  startTime: '09:00',
  endTime: '11:00',
  reminderIntervalMinutes: 60,
  enabled: true,
  exercises: [{exerciseId: 'push', durationSeconds: 180, order: 0}],
  createdAt: '2026-07-10T00:00:00.000Z',
  updatedAt: '2026-07-10T00:00:00.000Z',
};

it('finds the latest displayed workout rather than relying on notification array order', async () => {
  mockDisplayed.mockResolvedValueOnce([
    {
      notification: {
        data: {exerciseId: 'new', durationSeconds: '90', scheduledAt: '200'},
      },
    },
    {notification: {data: {exerciseId: 'old', scheduledAt: '100'}}},
    {notification: {data: {other: 'unrelated'}}},
  ]);
  await expect(getLatestDisplayedWorkoutRequest()).resolves.toMatchObject({
    exerciseId: 'new',
    durationSeconds: 90,
  });
});
it('orders legacy iOS reminders using the OS delivery date', async () => {
  mockDisplayed.mockResolvedValueOnce([
    {date: '2026-10-19T10:00:00Z', notification: {data: {exerciseId: 'old'}}},
    {date: '2026-10-19T11:00:00Z', notification: {data: {exerciseId: 'new'}}},
  ]);
  await expect(getLatestDisplayedWorkoutRequest()).resolves.toMatchObject({
    exerciseId: 'new',
  });
});

it('handles delivery separately from taps and ignores malformed payloads', () => {
  const opened = jest.fn();
  const delivered = jest.fn();
  subscribeToWorkoutNotificationOpens(opened, delivered);
  mockForeground?.({
    type: 3,
    detail: {
      notification: {data: {exerciseId: 'push', durationSeconds: '120'}},
    },
  });
  expect(delivered).toHaveBeenCalledWith(
    expect.objectContaining({exerciseId: 'push', durationSeconds: 120}),
  );
  expect(opened).not.toHaveBeenCalled();
  mockForeground?.({
    type: 1,
    detail: {notification: {data: {exerciseId: 'push'}}},
  });
  expect(opened).toHaveBeenCalledTimes(1);
  mockForeground?.({type: 3, detail: {notification: {data: {exerciseId: ''}}}});
  expect(delivered).toHaveBeenCalledTimes(1);
});

describe('daily workout notifications', () => {
  beforeEach(() => {
    mockCreateTriggerNotification.mockClear();
  });

  it('schedules every remaining slot with the planned exercise duration', async () => {
    const scheduled = await scheduleDailyWorkoutPlans(
      [plan],
      [exercise],
      new Date(2026, 6, 10, 8, 0, 0),
    );

    expect(scheduled).toBe(3);
    expect(mockCreateTriggerNotification).toHaveBeenCalledTimes(3);
    expect(mockCreateTriggerNotification).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        title: 'Morning strength · time to move',
        body: 'Push-Up • 3 min — tap to begin',
        data: expect.objectContaining({
          exerciseId: 'push',
          durationSeconds: '180',
          dailyPlanId: 'plan_1',
        }),
      }),
      expect.objectContaining({
        type: 0,
        timestamp: new Date(2026, 6, 10, 9, 0, 0).getTime(),
      }),
    );
  });

  it('uses the silent channel when selected', async () => {
    await scheduleDailyWorkoutPlans(
      [
        {
          ...plan,
          notificationSound: 'silent',
          exercises: [
            {exerciseId: 'push', durationSeconds: 60, sets: 1, order: 0},
          ],
        },
      ],
      [exercise],
      new Date(2026, 6, 10, 8, 0, 0),
      () => 0,
    );

    expect(mockCreateTriggerNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        android: expect.objectContaining({
          channelId: 'movement-reminders-silent',
        }),
        ios: undefined,
      }),
      expect.anything(),
    );
  });

  it('skips disabled plans and missing exercises', async () => {
    expect(
      await scheduleDailyWorkoutPlans(
        [{...plan, enabled: false}],
        [exercise],
        new Date(2026, 6, 10, 8, 0, 0),
      ),
    ).toBe(0);
    expect(
      await scheduleDailyWorkoutPlans(
        [plan],
        [],
        new Date(2026, 6, 10, 8, 0, 0),
      ),
    ).toBe(0);
    expect(mockCreateTriggerNotification).not.toHaveBeenCalled();
  });
});
