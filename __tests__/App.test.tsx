/**
 * @format
 */

import 'react-native';
import React from 'react';
import {
  Alert,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import {
  getInitialWorkoutRequest,
  getLatestDisplayedWorkoutRequest,
  subscribeToWorkoutNotificationOpens,
} from '../src/services/notifications';
import * as syncApi from '../src/services/api/syncApi';
import * as authApi from '../src/services/api/authApi';
import * as leaderboardApi from '../src/services/api/leaderboardApi';
import App from '../App';
import {
  getMuscleActivityCounts,
  getDailyWorkoutPlans,
} from '../src/database/workoutDatabase';
import {summarizeMuscleActivity} from '../src/services/dailyPlans';

// Note: test renderer must be required after react-native.
import renderer, {act} from 'react-test-renderer';

jest.mock('../src/components/HealthNuggetCard', () => ({
  HealthNuggetCard: () => null,
}));

jest.mock('../src/services/api/backendConfig', () => ({
  LOCAL_MOCK_BACKEND_ENABLED: true,
}));

const sampleExercises = [
  {
    id: 'exercise_push_up',
    name: 'Push-Up',
    description: 'A bodyweight chest, shoulders, triceps, and core exercise.',
    steps: ['Start in a high plank.', 'Lower with control.', 'Press back up.'],
    durationMinutes: 5,
    muscleGroups: ['chest', 'shoulders', 'triceps', 'core'],
    equipment: ['bodyweight'],
    createdAt: '2026-05-04T00:00:00.000Z',
    updatedAt: '2026-05-04T00:00:00.000Z',
  },
  {
    id: 'exercise_desk_squat',
    name: 'Desk Squat',
    description: 'A lower-body reset between meetings.',
    steps: [
      'Stand tall.',
      'Sit back and down.',
      'Drive up through your heels.',
    ],
    durationMinutes: 3,
    muscleGroups: ['quadriceps', 'glutes'],
    equipment: ['bodyweight'],
    createdAt: '2026-05-04T00:00:00.000Z',
    updatedAt: '2026-05-04T00:00:00.000Z',
  },
];

const savedPlan = {
  id: 'plan_1',
  label: 'Every hour · 09:00–17:00',
  intervalMinutes: 60,
  startTime: '09:00',
  endTime: '17:00',
  days: [1, 2, 3, 4, 5],
  mode: 'random',
  enabled: true,
  createdAt: '2026-07-01T00:00:00.000Z',
  updatedAt: '2026-07-01T00:00:00.000Z',
};

const mockLogSession = jest.fn(async (entry: any) => ({
  id: 'session_1',
  ...entry,
}));
const mockRecordExerciseMastery = jest.fn(async (entry: any) => ({
  exerciseId: entry.exerciseId,
  completedCount: 1,
  cleanStreak: 1,
  bestSeconds: entry.actualSeconds,
  progressionReady: false,
  lastCompletedAt: entry.completedAt,
}));
const mockSaveRecoveryCheckIn = jest.fn(async (entry: any) => ({
  id: 'recovery_1',
  createdAt: '2026-07-12T00:00:00.000Z',
  ...entry,
}));
const mockSaveReminderPlan = jest.fn(async (plan: any) => ({
  ...savedPlan,
  ...plan,
}));
const mockGetReminderPlans = jest.fn(async () => [] as unknown[]);
const mockSetSetting = jest.fn(
  async (_key: string, _value: string) => undefined,
);
const mockGetSetting = jest.fn(async (key: string) => {
  if (key === 'walkthrough.completed.v1') {
    return '1';
  }
  if (key === 'onboardingAssessment') {
    return JSON.stringify({
      goal: 'desk_mobility',
      level: 'beginner',
      timeAvailability: 5,
      equipment: ['none'],
      limitations: [],
      workoutDays: [1, 2, 3, 4, 5],
      reminderTime: '09:00',
      completedAt: '2026-07-12T00:00:00.000Z',
    });
  }
  return null;
});
const mockRescheduleReminders = jest.fn(
  async (_plans?: unknown, _exercises?: unknown) => 0,
);
const mockEnsurePermission = jest.fn(async () => true);
const mockSaveDailyWorkoutPlan = jest.fn(async (plan: any) => ({
  id: 'daily_1',
  createdAt: '2026-07-10T00:00:00.000Z',
  updatedAt: '2026-07-10T00:00:00.000Z',
  ...plan,
}));

// The factories run when the mocked modules are first required — before the
// `const mock…` initializers above — so every reference must be lazy (inside a
// function body), never a direct property value.
jest.mock('../src/database/workoutDatabase', () => ({
  initializeDatabase: jest.fn(async () => undefined),
  seedInitialWorkoutData: jest.fn(async () => undefined),
  getExercises: jest.fn(async () => sampleExercises),
  getReminderPlans: () => mockGetReminderPlans(),
  getWeeklyFocusSettings: jest.fn(async () => []),
  getSetting: (key: string) => mockGetSetting(key),
  setSetting: (key: string, value: string) => mockSetSetting(key, value),
  getDayActivity: jest.fn(async () => []),
  getRecentSessions: jest.fn(async () => []),
  getCompletedSessionsForDate: jest.fn(async () => []),
  getExerciseMastery: jest.fn(async () => []),
  getRecentRecoveryCheckIns: jest.fn(async () => []),
  getTotalXp: jest.fn(async () => 0),
  getDailyWorkoutPlans: jest.fn(async () => []),
  getMuscleActivityCounts: jest.fn(async () => ({
    chest: 2,
    back: 1,
    shoulders: 1,
    biceps: 1,
    triceps: 1,
    core: 3,
    glutes: 2,
    quadriceps: 2,
    hamstrings: 1,
    calves: 1,
    hip_flexors: 0,
    adductors: 0,
    abductors: 0,
    forearms: 0,
    mobility: 0,
    cardio: 0,
    full_body: 0,
  })),
  saveDailyWorkoutPlan: (plan: any) => mockSaveDailyWorkoutPlan(plan),
  deleteDailyWorkoutPlan: jest.fn(async () => undefined),
  createExercise: jest.fn(async () => sampleExercises[0]),
  logSession: (entry: any) => mockLogSession(entry),
  recordExerciseMastery: (entry: any) => mockRecordExerciseMastery(entry),
  saveRecoveryCheckIn: (entry: any) => mockSaveRecoveryCheckIn(entry),
  saveReminderPlan: (plan: any) => mockSaveReminderPlan(plan),
  setReminderPlanEnabled: jest.fn(async () => undefined),
  deleteReminderPlan: jest.fn(async () => undefined),
  // Account/auth store — signed-out by default (no saved token).
  deleteSetting: jest.fn(async () => undefined),
  insertUser: jest.fn(async () => undefined),
  findUserByEmail: jest.fn(async () => null),
  findUserByToken: jest.fn(async () => null),
  setUserToken: jest.fn(async () => undefined),
}));

jest.mock('../src/services/notifications', () => ({
  isNotificationSupportAvailable: jest.fn(() => true),
  ensureNotificationPermission: () => mockEnsurePermission(),
  rescheduleReminders: (plans: any, exercises: any) =>
    mockRescheduleReminders(plans, exercises),
  getInitialExerciseId: jest.fn(async () => null),
  subscribeToNotificationOpens: jest.fn(() => () => undefined),
  getInitialWorkoutRequest: jest.fn(async () => null),
  getLatestDisplayedWorkoutRequest: jest.fn(async () => null),
  subscribeToWorkoutNotificationOpens: jest.fn(() => () => undefined),
  scheduleDailyWorkoutPlans: jest.fn(async () => 0),
  registerBackgroundEvents: jest.fn(),
}));

jest.mock('react-native/Libraries/Vibration/Vibration', () => ({
  vibrate: jest.fn(),
  cancel: jest.fn(),
}));

function renderedText(tree: renderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat(Infinity)
    .join(' ');
}

function findByLabel(
  tree: renderer.ReactTestRenderer,
  accessibilityLabel: string,
) {
  return tree.root
    .findAllByType(Pressable)
    .find(item => item.props.accessibilityLabel === accessibilityLabel);
}

let currentTree: renderer.ReactTestRenderer | null = null;

async function createApp(): Promise<renderer.ReactTestRenderer> {
  await act(async () => {
    currentTree = renderer.create(<App />);
  });

  return currentTree!;
}

async function press(
  tree: renderer.ReactTestRenderer,
  accessibilityLabel: string,
) {
  const target = findByLabel(tree, accessibilityLabel);
  expect(target).toBeDefined();

  await act(async () => {
    target!.props.onPress();
  });
}

it('keeps bottom tabs compact without shrinking accessible tap targets', async () => {
  const tree = await createApp();
  const home = findByLabel(tree, 'Home tab')!;
  expect(StyleSheet.flatten(home.props.style).minHeight).toBeGreaterThanOrEqual(
    48,
  );
  const bar = tree.root.findByProps({testID: 'bottom-tab-bar'});
  expect(StyleSheet.flatten(bar.props.style).paddingBottom).toBe(0);
  expect(StyleSheet.flatten(bar.props.style).paddingTop).toBe(4);
});

beforeEach(() => {
  jest.mocked(AppState.addEventListener).mockClear();
  jest.mocked(AppState.addEventListener).mockReturnValue({remove: jest.fn()});
  mockLogSession.mockClear();
  mockRecordExerciseMastery.mockClear();
  mockSaveRecoveryCheckIn.mockClear();
  mockSaveReminderPlan.mockClear();
  mockSaveDailyWorkoutPlan.mockClear();
  mockRescheduleReminders.mockClear();
  mockEnsurePermission.mockClear();
  mockGetReminderPlans.mockImplementation(async () => []);
  mockSetSetting.mockClear();
  mockGetSetting.mockClear();
  mockGetSetting.mockImplementation(async (key: string) => {
    if (key === 'walkthrough.completed.v1') {
      return '1';
    }
    if (key === 'onboardingAssessment') {
      return JSON.stringify({
        goal: 'desk_mobility',
        level: 'beginner',
        timeAvailability: 5,
        equipment: ['none'],
        limitations: [],
        workoutDays: [1, 2, 3, 4, 5],
        reminderTime: '09:00',
        completedAt: '2026-07-12T00:00:00.000Z',
      });
    }
    return null;
  });
});

afterEach(async () => {
  // Unmount before switching timer modes so the app's intervals (session
  // timer, home-screen clock) never outlive the test.
  if (currentTree) {
    await act(async () => {
      currentTree!.unmount();
    });
    currentTree = null;
  }

  jest.useRealTimers();
});

it('shows today-only worked muscles and applicable planned muscles on Home', async () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 7, 12));
  jest
    .mocked(getMuscleActivityCounts)
    .mockResolvedValueOnce(summarizeMuscleActivity([{muscleGroups: ['back']}]))
    .mockResolvedValueOnce(
      summarizeMuscleActivity([{muscleGroups: ['chest']}]),
    );
  jest.mocked(getDailyWorkoutPlans).mockResolvedValueOnce([
    {
      id: 'today',
      label: 'Today',
      dateKey: '2026-10-07',
      enabled: true,
      startTime: '09:00',
      endTime: '17:00',
      reminderIntervalMinutes: 60,
      exercises: [
        {exerciseId: 'exercise_desk_squat', order: 0, durationSeconds: 60},
      ],
      createdAt: '',
      updatedAt: '',
    },
  ]);
  const tree = await createApp();
  expect(getMuscleActivityCounts).toHaveBeenCalledWith('2026-10-07');
  const text = renderedText(tree);
  expect(text).toContain('Today’s muscle map');
  expect(text).toContain('✓ Worked today: Chest');
  expect(text).toContain('◇ Planned today: Glutes, Quads');
  expect(text).toContain('— Unworked: Back');
});

it('refreshes today’s muscle date immediately when returning from the background', async () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 7, 23, 59));
  const listener = jest.spyOn(AppState, 'addEventListener');
  try {
    await createApp();
    expect(listener).toHaveBeenCalledWith('change', expect.any(Function));
    jest.setSystemTime(new Date(2026, 9, 8, 8));
    await act(async () => {
      listener.mock.calls.find(call => call[0] === 'change')![1]('active');
    });
    expect(getMuscleActivityCounts).toHaveBeenLastCalledWith('2026-10-08');
  } finally {
    listener.mockRestore();
  }
});

it('adds from the muscle map without replacing today’s saved exercises', async () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 19, 12));
  const existing = {
    id: 'today',
    label: 'Existing day',
    dateKey: '2026-10-19',
    enabled: true,
    startTime: '09:00',
    endTime: '17:00',
    reminderIntervalMinutes: 60,
    exercises: [
      {
        exerciseId: 'exercise_desk_squat',
        durationSeconds: 120,
        sets: 2,
        order: 0,
      },
    ],
    createdAt: '',
    updatedAt: '',
  };
  jest
    .mocked(getDailyWorkoutPlans)
    .mockResolvedValueOnce([existing])
    .mockResolvedValueOnce([existing])
    .mockResolvedValueOnce([
      {
        ...existing,
        exercises: [
          ...existing.exercises,
          {
            exerciseId: 'exercise_push_up',
            durationSeconds: 300,
            sets: 1,
            order: 1,
          },
        ],
      },
    ]);
  const tree = await createApp();
  const chest = tree.root
    .findAllByType(Pressable)
    .find(node => node.props.accessibilityLabel?.startsWith('Chest:'));
  await act(async () => {
    chest!.props.onLongPress();
  });
  await press(tree, 'Choose exercises for Chest');
  await press(tree, 'Add Push-Up');
  expect(mockSaveDailyWorkoutPlan).toHaveBeenCalledWith(
    expect.objectContaining({
      id: 'today',
      exercises: [
        ...existing.exercises,
        {
          exerciseId: 'exercise_push_up',
          durationSeconds: 300,
          sets: 1,
          order: 1,
        },
      ],
    }),
  );
  await press(tree, 'Close muscle planning');
  expect(renderedText(tree)).toContain('Existing day');
  expect(renderedText(tree)).toContain('Push-Up');
  expect(renderedText(tree)).toContain('Desk Squat');
});

it('saves a weekly muscle focus from the map menu without changing a plan', async () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 19, 12));
  const tree = await createApp();
  await press(tree, 'Manage weekly muscle focus');
  await press(tree, 'Plan Chest');
  await press(tree, 'Add Chest to weekly focus');
  expect(mockSetSetting).toHaveBeenCalledWith(
    'weeklyMuscleFocus.v1.2026-10-19',
    '["chest"]',
  );
  expect(mockSaveDailyWorkoutPlan).not.toHaveBeenCalled();
});

it('queues the current mobile preferences and lists when weekly focus changes', async () => {
  const spy = jest.spyOn(syncApi, 'buildWorkoutSyncPayload');
  try {
    const tree = await createApp();
    await press(tree, 'Manage weekly muscle focus');
    await press(tree, 'Plan Chest');
    await press(tree, 'Add Chest to weekly focus');
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        themeMode: 'light',
        weeklyMuscleFocus: expect.any(Array),
        reminders: [],
        exercises: sampleExercises,
      }),
    );
  } finally {
    spy.mockRestore();
  }
});

it('shows the notification exercise on Home and starts its scheduled duration', async () => {
  jest.mocked(getInitialWorkoutRequest).mockResolvedValueOnce({
    exerciseId: 'exercise_push_up',
    durationSeconds: 180,
  });
  const tree = await createApp();
  expect(findByLabel(tree, 'Start reminded exercise: Push-Up')).toBeDefined();
  expect(renderedText(tree)).toContain('From your reminder');
  await press(tree, 'Start reminded exercise: Push-Up');
  expect(renderedText(tree)).toContain('03:00');
});

it('shows a delivered notification on Home without automatically starting a timer', async () => {
  jest.mocked(subscribeToWorkoutNotificationOpens).mockClear();
  const tree = await createApp();
  const calls = jest.mocked(subscribeToWorkoutNotificationOpens).mock.calls;
  const delivered = calls[calls.length - 1][1]!;
  await act(async () => {
    delivered({exerciseId: 'exercise_desk_squat', durationSeconds: 120});
  });
  expect(
    findByLabel(tree, 'Start reminded exercise: Desk Squat'),
  ).toBeDefined();
  expect(renderedText(tree)).toContain('From your reminder');
});

it('keeps an active timer running when another reminder arrives', async () => {
  jest.mocked(subscribeToWorkoutNotificationOpens).mockClear();
  const tree = await createApp();
  await press(tree, 'Start Push-Up');
  const calls = jest.mocked(subscribeToWorkoutNotificationOpens).mock.calls;
  await act(async () => {
    calls[calls.length - 1][1]!({
      exerciseId: 'exercise_desk_squat',
      durationSeconds: 120,
    });
  });
  expect(
    findByLabel(tree, 'Start reminded exercise: Desk Squat'),
  ).toBeUndefined();
  expect(renderedText(tree)).toContain('Push-Up');
});

it('restores a displayed reminder when opening the app normally', async () => {
  jest.mocked(getLatestDisplayedWorkoutRequest).mockResolvedValueOnce({
    exerciseId: 'exercise_desk_squat',
    durationSeconds: 90,
  });
  const tree = await createApp();
  expect(
    findByLabel(tree, 'Start reminded exercise: Desk Squat'),
  ).toBeDefined();
});

it('shows Daily Goal before the break and coach cards on Home', async () => {
  const tree = await createApp();
  const text = renderedText(tree);
  expect(text.indexOf('Daily goal')).toBeGreaterThan(-1);
  expect(text.indexOf('Daily goal')).toBeLessThan(
    text.indexOf('Ready for a movement break?'),
  );
  expect(text.indexOf('Daily goal')).toBeLessThan(
    text.indexOf('TODAY’S COACH'),
  );
});

it('renders the home screen with streak, goal, and quick picks', async () => {
  const tree = await createApp();
  const text = renderedText(tree);

  expect(text).toContain('RepBreak');
  expect(text).toContain('Ready for a movement break?');
  expect(text).toContain('Daily goal');
  expect(text).toContain('Push-Up');
  expect(mockRescheduleReminders).toHaveBeenCalled();
});

it('guides a first-time user through every core area and remembers completion', async () => {
  mockGetSetting.mockImplementation(async (key: string) => {
    if (key === 'walkthrough.completed.v1') {
      return null;
    }
    if (key === 'onboardingAssessment') {
      return JSON.stringify({
        goal: 'desk_mobility',
        level: 'beginner',
        timeAvailability: 5,
        equipment: ['none'],
        limitations: [],
        workoutDays: [1, 2, 3, 4, 5],
        reminderTime: '09:00',
        completedAt: '2026-07-12T00:00:00.000Z',
      });
    }
    return null;
  });

  const tree = await createApp();

  expect(renderedText(tree)).toContain('Welcome to RepBreak');
  expect(renderedText(tree)).toContain('Step 1 of 8');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain('Start a guided break');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain('Build your daily plan');
  expect(renderedText(tree)).toContain('Daily plan');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain('Explore your exercise library');
  expect(renderedText(tree)).toContain('Library');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain('Schedule movement reminders');
  expect(renderedText(tree)).toContain('Reminders');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain('Track progress that matters');
  expect(renderedText(tree)).toContain('Your progress');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain('Compete and sync');
  expect(renderedText(tree)).toContain('Leaderboards');

  await press(tree, 'Next walkthrough step');
  expect(renderedText(tree)).toContain("You're ready to move");

  await press(tree, 'Finish walkthrough');
  expect(mockSetSetting).toHaveBeenCalledWith('walkthrough.completed.v1', '1');
  expect(renderedText(tree)).not.toContain('Step 8 of 8');
  expect(renderedText(tree)).toContain('Ready for a movement break?');
});

it('lets the local admin restart the walkthrough from the account screen', async () => {
  mockGetSetting.mockImplementation(async (key: string) => {
    if (key === 'auth.token') {
      return 'offline_admin_session';
    }
    if (key === 'walkthrough.completed.v1') {
      return '1';
    }
    if (key === 'onboardingAssessment') {
      return JSON.stringify({
        goal: 'desk_mobility',
        level: 'beginner',
        timeAvailability: 5,
        equipment: ['none'],
        limitations: [],
        workoutDays: [1, 2, 3, 4, 5],
        reminderTime: '09:00',
        completedAt: '2026-07-12T00:00:00.000Z',
      });
    }
    return null;
  });

  const tree = await createApp();

  await press(tree, 'Account: Admin');
  expect(renderedText(tree)).toContain('Start walkthrough tutorial');

  await press(tree, 'Start walkthrough tutorial');
  expect(mockSetSetting).toHaveBeenCalledWith('walkthrough.completed.v1', '0');
  expect(renderedText(tree)).toContain('Welcome to RepBreak');
});

it('shows the library with search and filters', async () => {
  const tree = await createApp();

  await press(tree, 'Library tab');

  const text = renderedText(tree);
  expect(text).toContain('Library');
  expect(text).toContain('Push-Up');
  expect(text).toContain('Desk Squat');
});

it('shows a dedicated Plans tab with a daily builder and muscle body map', async () => {
  const tree = await createApp();

  await press(tree, 'Plans tab');

  const text = renderedText(tree);
  expect(text).toContain('Daily plan');
  expect(text).toContain('Muscle map');
  expect(text).toContain('Chest');
  expect(text).toContain('2 sessions');
  expect(text).toContain('Build today’s workout');
});

it('opens the daily builder with sets, recurrence, interval, and sound controls', async () => {
  const tree = await createApp();

  await press(tree, 'Plans tab');
  await press(tree, 'Build daily workout plan');

  const text = renderedText(tree);
  expect(text).toContain('Build your plan');
  expect(text).toContain('FIRST EXERCISE');
  expect(text).toContain('Every hour');
  expect(text).toContain('Every day');
  expect(text).toContain('Sound on');
  expect(text).toContain('Silent');
});

it('lets a signed-out user create a third plan on a different date', async () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 19, 12));
  jest.mocked(getDailyWorkoutPlans).mockResolvedValueOnce(
    ['2026-10-20', '2026-10-21'].map(dateKey => ({
      id: dateKey,
      label: 'Existing plan',
      dateKey,
      enabled: false,
      startTime: '09:00',
      endTime: '17:00',
      reminderIntervalMinutes: 60,
      exercises: [],
      createdAt: '',
      updatedAt: '',
    })),
  );
  const tree = await createApp();
  await press(tree, 'Plans tab');
  await press(tree, 'Build daily workout plan');
  await press(tree, 'Add Push-Up to plan');
  await press(tree, 'Save daily workout plan');
  expect(mockSaveDailyWorkoutPlan).toHaveBeenCalledWith(
    expect.objectContaining({id: undefined, dateKey: '2026-10-19'}),
  );
});

it('saves exercise sets, every-day recurrence, and silent notifications', async () => {
  const tree = await createApp();

  await press(tree, 'Plans tab');
  await press(tree, 'Build daily workout plan');
  await press(tree, 'Add Push-Up to plan');
  await press(tree, 'Increase Push-Up sets');
  await press(tree, 'Increase Push-Up sets');
  await press(tree, 'Repeat workout every day');
  await press(tree, 'Use silent notifications');
  await press(tree, 'Save daily workout plan');

  expect(mockSaveDailyWorkoutPlan).toHaveBeenCalledWith(
    expect.objectContaining({
      recurrence: 'daily',
      notificationSound: 'silent',
      reminderIntervalMinutes: 60,
      startTime: '09:00',
      exercises: [
        expect.objectContaining({
          exerciseId: 'exercise_push_up',
          sets: 3,
        }),
      ],
    }),
  );
});

it('starts a session from a quick pick and ticks the timer', async () => {
  jest.useFakeTimers();
  const tree = await createApp();

  await press(tree, 'Start Push-Up');

  let text = renderedText(tree);
  expect(text).toContain('Push-Up');
  expect(text).toContain('05:00');
  expect(text).toContain('Start in a high plank.');

  await act(async () => {
    jest.advanceTimersByTime(1000);
  });

  text = renderedText(tree);
  expect(text).toContain('04:59');
});

it('finishing a session logs it and celebrates', async () => {
  jest.useFakeTimers();
  const tree = await createApp();

  await press(tree, 'Start Push-Up');

  await act(async () => {
    jest.advanceTimersByTime(30000);
  });

  await press(tree, 'Finish session now');

  expect(mockLogSession).toHaveBeenCalledWith(
    expect.objectContaining({
      exerciseId: 'exercise_push_up',
      status: 'completed',
      actualSeconds: 30,
      plannedSeconds: 300,
    }),
  );
  expect(mockRecordExerciseMastery).toHaveBeenCalledWith(
    expect.objectContaining({
      exerciseId: 'exercise_push_up',
      actualSeconds: 30,
      clean: true,
    }),
  );

  const text = renderedText(tree);
  expect(text).toContain('Break complete!');
  expect(text).toContain('Streak');
  expect(text).toContain('Recovery check-in');

  await press(tree, 'Pain level Mild');
  await press(tree, 'Energy level Better');
  act(() =>
    tree.root
      .findAllByType(TextInput)
      .find(input => input.props.accessibilityLabel === 'Reps completed')!
      .props.onChangeText('24'),
  );
  await press(tree, 'Save recovery check-in');
  expect(mockSaveRecoveryCheckIn).toHaveBeenCalledWith(
    expect.objectContaining({
      sessionId: 'session_1',
      exerciseId: 'exercise_push_up',
      painLevel: 'mild',
      energyLevel: 'better',
      quantity: 24,
    }),
  );

  expect(findByLabel(tree, 'Continue to home')).toBeUndefined();
  expect(renderedText(tree)).toContain('RepBreak');
});

it('completes automatically when the timer runs out', async () => {
  jest.useFakeTimers();
  const tree = await createApp();

  await press(tree, 'Start Desk Squat');

  await act(async () => {
    jest.advanceTimersByTime(3 * 60 * 1000 + 1000);
  });

  expect(mockLogSession).toHaveBeenCalledWith(
    expect.objectContaining({
      exerciseId: 'exercise_desk_squat',
      status: 'completed',
      actualSeconds: 180,
    }),
  );
  expect(renderedText(tree)).toContain('Break complete!');
});

it('quitting right away returns home without logging', async () => {
  jest.useFakeTimers();
  const tree = await createApp();

  await press(tree, 'Start Push-Up');
  await press(tree, 'Quit session');

  expect(mockLogSession).not.toHaveBeenCalled();
  expect(renderedText(tree)).toContain('Ready for a movement break?');
});

it('renders original icons and switches their active artwork for every tab', async () => {
  const tree = await createApp();
  const destinations = [
    ['Home', 'home'],
    ['Plans', 'plans'],
    ['Library', 'library'],
    ['Reminders', 'reminders'],
    ['Stats', 'stats'],
    ['Leaderboards', 'ranks'],
  ];
  for (const [tab, icon] of destinations) {
    await press(tree, `${tab} tab`);
    expect(
      tree.root.findAllByProps({testID: `navigation-icon-${icon}-active`})
        .length,
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAllByProps({testID: `navigation-icon-${icon}-inactive`}),
    ).toHaveLength(0);
    for (const [, other] of destinations.filter(([, name]) => name !== icon)) {
      expect(
        tree.root.findAllByProps({testID: `navigation-icon-${other}-inactive`})
          .length,
      ).toBeGreaterThan(0);
    }
  }
});

it('creates a reminder plan and reschedules notifications', async () => {
  const tree = await createApp();

  await press(tree, 'Reminders tab');
  expect(renderedText(tree)).toContain('No reminders yet');

  await press(tree, 'Create a new reminder');
  expect(renderedText(tree)).toContain('How often?');
  await press(tree, 'Choose Push-Up');
  await press(tree, 'Choose Desk Squat');

  mockGetReminderPlans.mockImplementation(async () => [savedPlan]);
  mockRescheduleReminders.mockClear();

  await press(tree, 'Save reminder');

  expect(mockEnsurePermission).toHaveBeenCalled();
  expect(mockSaveReminderPlan).toHaveBeenCalledWith(
    expect.objectContaining({
      intervalMinutes: 60,
      startTime: '09:00',
      endTime: '17:00',
      mode: 'ordered',
      exerciseIds: ['exercise_push_up', 'exercise_desk_squat'],
      enabled: true,
    }),
  );
  expect(mockRescheduleReminders).toHaveBeenCalled();
  expect(renderedText(tree)).toContain('Every hour · 09:00–17:00');
});

it('shows progress stats and lets the user change the daily goal', async () => {
  const tree = await createApp();

  await press(tree, 'Stats tab');

  const text = renderedText(tree);
  expect(text).toContain('Your progress');
  expect(text).toContain('Total XP');
  expect(text).toContain('Daily goal');

  await press(tree, 'Set daily goal to 4 breaks');
  expect(renderedText(tree)).toContain('4 breaks');
});

it('starts signed out and opens the optional account screen', async () => {
  const tree = await createApp();

  // Home works fully without an account; the header shows a generic avatar.
  expect(renderedText(tree)).toContain('Ready for a movement break?');

  await press(tree, 'Sign in or create account');

  const text = renderedText(tree);
  expect(text).toContain('Create your account');
  expect(text).toContain('Continue without an account');
  // Explicitly optional — leaderboards are the future hook.
  expect(text).toContain('leaderboards');

  await press(tree, 'Continue without an account');
  expect(renderedText(tree)).toContain('Ready for a movement break?');
});

it('shows the leaderboard, gated behind sign-in when signed out', async () => {
  const tree = await createApp();

  await press(tree, 'Leaderboards tab');

  const text = renderedText(tree);
  expect(text).toContain('Leaderboards');
  // Points rule is surfaced, the board is populated, and signed-out users
  // see the join gate.
  expect(text).toContain('10 points for every minute');
  expect(text).toContain('Coach Malik'); // a demo roster competitor
  expect(text).toContain('Sign in to compete');
});

// --- Email verification -------------------------------------------------------

const unverifiedAccount = {
  id: 'user_42',
  email: 'alex@example.com',
  displayName: 'Alex',
  emailVerified: false,
  createdAt: '2026-10-01T00:00:00.000Z',
};

/** A saved session for a real-server account (not the offline admin). */
function useSavedServerSession() {
  mockGetSetting.mockImplementation(async (key: string) => {
    if (key === 'auth.token') {
      return 'jwt_unverified';
    }
    if (key === 'walkthrough.completed.v1') {
      return '1';
    }
    if (key === 'onboardingAssessment') {
      return JSON.stringify({
        goal: 'desk_mobility',
        level: 'beginner',
        timeAvailability: 5,
        equipment: ['none'],
        limitations: [],
        workoutDays: [1, 2, 3, 4, 5],
        reminderTime: '09:00',
        completedAt: '2026-07-12T00:00:00.000Z',
      });
    }
    return null;
  });
}

it('shows report and block confirmations on another leaderboard player', async () => {
  useSavedServerSession();
  const profile = jest.spyOn(authApi, 'fetchProfile').mockResolvedValue({
    ...unverifiedAccount,
    emailVerified: true,
  });
  const board = jest.spyOn(leaderboardApi, 'fetchLeaderboard').mockResolvedValue({
    scope: 'week',
    canModerate: true,
    totalPlayers: 1,
    currentUserEntry: null,
    entries: [{playerId: 'test_player', name: 'Test Player', rank: 1, score: 10, isCurrentUser: false}],
  });
  const moderate = jest.spyOn(leaderboardApi, 'moderateLeaderboardPlayer').mockResolvedValue(undefined);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const choose = (label: string) => alert.mock.calls[alert.mock.calls.length - 1][2]
    ?.find(button => button.text === label)?.onPress?.();
  try {
    const tree = await createApp();
    await press(tree, 'Leaderboards tab');
    await press(tree, 'Report or block Test Player');
    await act(async () => { choose('Report name'); });
    expect(moderate).not.toHaveBeenCalled();
    await act(async () => { choose('Send report'); });
    expect(moderate).toHaveBeenCalledWith('test_player', 'report');
    expect(alert.mock.calls[alert.mock.calls.length - 1][0]).toBe('Report sent');
    await press(tree, 'Report or block Test Player');
    await act(async () => { choose('Block player'); });
    board.mockResolvedValue({scope: 'week', canModerate: true, totalPlayers: 1, currentUserEntry: null, entries: []});
    await act(async () => { choose('Block player'); });
    expect(moderate).toHaveBeenCalledWith('test_player', 'block');
    expect(findByLabel(tree, 'Report or block Test Player')).toBeUndefined();
  } finally {
    profile.mockRestore();
    board.mockRestore();
    moderate.mockRestore();
    alert.mockRestore();
  }
});

it('requires explicit confirmation and stays signed in when deletion fails', async () => {
  useSavedServerSession();
  const profile = jest
    .spyOn(authApi, 'fetchProfile')
    .mockResolvedValue(unverifiedAccount);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  try {
    const tree = await createApp();
    await press(tree, 'Account: Alex');
    await press(tree, 'Delete account');
    const deletion = jest.spyOn(authApi, 'deleteAccount');
    try {
      deletion.mockRejectedValueOnce(
        new authApi.AuthError('network', 'Could not reach RepBreak.'),
      );
      const buttons = alert.mock.calls[0][2];
      expect(buttons?.some(button => button.style === 'cancel')).toBe(true);
      expect(deletion).not.toHaveBeenCalled();
      await act(async () => {
        buttons?.find(button => button.style === 'destructive')?.onPress?.();
      });
      expect(deletion).toHaveBeenCalledWith('jwt_unverified');
      expect(renderedText(tree)).toContain('Could not reach RepBreak.');
      expect(renderedText(tree)).toContain('Sign out');

      deletion.mockResolvedValueOnce(undefined);
      await press(tree, 'Delete account');
      await act(async () => {
        alert.mock.calls[1][2]
          ?.find(button => button.style === 'destructive')
          ?.onPress?.();
      });
      expect(renderedText(tree)).not.toContain('Sign out');
    } finally {
      deletion.mockRestore();
    }
  } finally {
    alert.mockRestore();
    profile.mockRestore();
  }
});

it('asks an unverified account to confirm its email, resends, and clears on refresh', async () => {
  useSavedServerSession();
  const profile = jest
    .spyOn(authApi, 'fetchProfile')
    .mockResolvedValue(unverifiedAccount);
  const resend = jest
    .spyOn(authApi, 'resendVerificationEmail')
    .mockResolvedValue({email: unverifiedAccount.email});

  try {
    const tree = await createApp();
    await press(tree, 'Account: Alex');

    let text = renderedText(tree);
    expect(text).toContain('Confirm your email');
    expect(text).toContain('alex@example.com');
    // The leaderboard card explains the gate instead of claiming a rank.
    expect(text).toContain('Confirm your email above');
    expect(text).not.toContain("You're on the board");

    await press(tree, 'Resend verification email');
    expect(resend).toHaveBeenCalledWith('jwt_unverified');
    expect(renderedText(tree)).toContain('Sent! Check alex@example.com');

    // The link was opened in the mail app; a refresh picks up the new flag.
    profile.mockResolvedValue({...unverifiedAccount, emailVerified: true});
    await press(tree, 'I have confirmed my email, refresh');

    text = renderedText(tree);
    expect(text).not.toContain('Confirm your email');
    expect(text).toContain("You're on the board");
  } finally {
    profile.mockRestore();
    resend.mockRestore();
  }
});

it('re-checks an unverified account when the app returns to the foreground', async () => {
  useSavedServerSession();
  const profile = jest
    .spyOn(authApi, 'fetchProfile')
    .mockResolvedValue(unverifiedAccount);

  try {
    const tree = await createApp();
    await press(tree, 'Account: Alex');
    expect(renderedText(tree)).toContain('Confirm your email');

    profile.mockResolvedValue({...unverifiedAccount, emailVerified: true});
    const changeHandlers = jest
      .mocked(AppState.addEventListener)
      .mock.calls.filter(call => call[0] === 'change')
      .map(call => call[1] as (state: string) => void);
    expect(changeHandlers.length).toBeGreaterThan(0);
    await act(async () => {
      changeHandlers.forEach(handler => handler('active'));
    });

    expect(renderedText(tree)).not.toContain('Confirm your email');
  } finally {
    profile.mockRestore();
  }
});

it('gates the leaderboard for a signed-in but unverified account', async () => {
  useSavedServerSession();
  const profile = jest
    .spyOn(authApi, 'fetchProfile')
    .mockResolvedValue(unverifiedAccount);

  try {
    const tree = await createApp();
    await press(tree, 'Leaderboards tab');

    const text = renderedText(tree);
    expect(text).toContain('Confirm your email to compete');
    expect(text).not.toContain('Sign in to compete');
    expect(text).toContain('Coach Malik'); // the board is still shown
    expect(text).not.toContain('(you)'); // but the viewer is not ranked
    expect(text).not.toContain('Your rank');
  } finally {
    profile.mockRestore();
  }
});
