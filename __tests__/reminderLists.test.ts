import type {Exercise, ReminderPlan} from '../src/models';
import {rescheduleReminders} from '../src/services/notifications';

const mockCreate = jest.fn(
  async (_notification: any, _trigger: any) => undefined,
);
const mockCancel = jest.fn(async () => undefined);
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createTriggerNotification: (notification: any, trigger: any) =>
      mockCreate(notification, trigger),
    cancelTriggerNotifications: () => mockCancel(),
  },
  TriggerType: {TIMESTAMP: 0},
}));
const exercises = ['a', 'b', 'c'].map(
  id => ({id, name: id, durationMinutes: 2} as Exercise),
);
const plan: ReminderPlan = {
  id: 'reminder',
  label: 'Break',
  mode: 'ordered',
  exerciseIds: ['b', 'a'],
  intervalMinutes: 60,
  startTime: '09:00',
  endTime: '11:00',
  days: [1, 2, 3, 4, 5],
  enabled: true,
  createdAt: new Date(2026, 6, 6, 8).toISOString(),
  updatedAt: new Date(2026, 6, 6, 8).toISOString(),
};
const ids = () =>
  mockCreate.mock.calls.map(([notification]) => notification.data.exerciseId);
beforeEach(() => jest.clearAllMocks());

it('keeps ordered reminders on distinct calendar days across fall DST', async () => {
  await rescheduleReminders(
    [
      {
        ...plan,
        days: [0, 1, 2, 3, 4, 5, 6],
        endTime: '09:00',
        createdAt: new Date(2026, 9, 31, 8).toISOString(),
      },
    ],
    exercises,
    new Date(2026, 10, 1, 0, 30),
  );
  const dates = mockCreate.mock.calls.map(([, trigger]) =>
    new Date(trigger.timestamp).getDate(),
  );
  expect(dates.slice(0, 3)).toEqual([1, 2, 3]);
  expect(ids().slice(0, 3)).toEqual(['a', 'b', 'a']);
});

it('never substitutes random library exercises for an ordered plan without a list', async () => {
  expect(
    await rescheduleReminders(
      [{...plan, exerciseIds: undefined}],
      exercises,
      new Date(2026, 6, 6, 8),
    ),
  ).toBe(0);
});

it('cycles only the selected exercises in saved order across days', async () => {
  await rescheduleReminders(
    [plan],
    exercises,
    new Date(2026, 6, 6, 8),
    () => 0.99,
  );
  expect(ids().slice(0, 7)).toEqual(['b', 'a', 'b', 'a', 'b', 'a', 'b']);
  expect(new Set(ids())).toEqual(new Set(['a', 'b']));
  expect(mockCancel).toHaveBeenCalledTimes(1);
});

it('does not restart the ordered cycle on refresh or after a weekend', async () => {
  await rescheduleReminders([plan], exercises, new Date(2026, 6, 6, 9, 30));
  expect(ids().slice(0, 3)).toEqual(['a', 'b', 'a']);
  mockCreate.mockClear();
  await rescheduleReminders([plan], exercises, new Date(2026, 6, 13, 8));
  expect(ids().slice(0, 3)).toEqual(['a', 'b', 'a']);
});

it('randomly samples only selected exercises, allowing repeats', async () => {
  const random = jest.fn().mockReturnValue(0.99);
  await rescheduleReminders(
    [{...plan, mode: 'random'}],
    exercises,
    new Date(2026, 6, 6, 8),
    random,
  );
  expect(new Set(ids())).toEqual(new Set(['a']));
  mockCreate.mockClear();
  await rescheduleReminders(
    [{...plan, mode: 'random'}],
    exercises,
    new Date(2026, 6, 6, 8),
    () => 0,
  );
  expect(new Set(ids())).toEqual(new Set(['b']));
});

it('skips missing selections without falling back to unselected exercises', async () => {
  for (const exerciseIds of [[], ['deleted']]) {
    expect(
      await rescheduleReminders(
        [{...plan, exerciseIds}],
        exercises,
        new Date(2026, 6, 6, 8),
      ),
    ).toBe(0);
  }
  await rescheduleReminders(
    [{...plan, exerciseIds: ['deleted', 'b', 'b']}],
    exercises,
    new Date(2026, 6, 6, 8),
  );
  expect(new Set(ids())).toEqual(new Set(['b']));
});

it('preserves legacy single-exercise and whole-library random reminders', async () => {
  await rescheduleReminders(
    [{...plan, exerciseIds: undefined, mode: 'exercise', exerciseId: 'a'}],
    exercises,
    new Date(2026, 6, 6, 8),
  );
  expect(new Set(ids())).toEqual(new Set(['a']));
  mockCreate.mockClear();
  await rescheduleReminders(
    [{...plan, exerciseIds: undefined, mode: 'random'}],
    exercises,
    new Date(2026, 6, 6, 8),
    () => 0.99,
  );
  expect(new Set(ids())).toEqual(new Set(['c']));
});

it('does not schedule disabled plans or empty libraries', async () => {
  expect(
    await rescheduleReminders([{...plan, enabled: false}], exercises),
  ).toBe(0);
  expect(await rescheduleReminders([plan], [], new Date(2026, 6, 6, 8))).toBe(
    0,
  );
  expect(mockCreate).not.toHaveBeenCalled();
});
