/**
 * @format
 */

import 'react-native';
import React from 'react';
import {Pressable, Text} from 'react-native';
import App from '../App';

// Note: test renderer must be required after react-native.
import renderer, {act} from 'react-test-renderer';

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
const mockGetSetting = jest.fn(async (key: string) => {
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
  getSetting: (key: string) => mockGetSetting(key),
  setSetting: jest.fn(async () => undefined),
  getDayActivity: jest.fn(async () => []),
  getRecentSessions: jest.fn(async () => []),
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

beforeEach(() => {
  mockLogSession.mockClear();
  mockRecordExerciseMastery.mockClear();
  mockSaveRecoveryCheckIn.mockClear();
  mockSaveReminderPlan.mockClear();
  mockSaveDailyWorkoutPlan.mockClear();
  mockRescheduleReminders.mockClear();
  mockEnsurePermission.mockClear();
  mockGetReminderPlans.mockImplementation(async () => []);
  mockGetSetting.mockClear();
  mockGetSetting.mockImplementation(async (key: string) => {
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

it('renders the home screen with streak, goal, and quick picks', async () => {
  const tree = await createApp();
  const text = renderedText(tree);

  expect(text).toContain('WorkoutPal');
  expect(text).toContain('Ready for a movement break?');
  expect(text).toContain('Daily goal');
  expect(text).toContain('Push-Up');
  expect(mockRescheduleReminders).toHaveBeenCalled();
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
  await press(tree, 'Save recovery check-in');
  expect(mockSaveRecoveryCheckIn).toHaveBeenCalledWith(
    expect.objectContaining({
      sessionId: 'session_1',
      exerciseId: 'exercise_push_up',
      painLevel: 'mild',
      energyLevel: 'better',
    }),
  );

  await press(tree, 'Continue to home');
  expect(renderedText(tree)).toContain('WorkoutPal');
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

it('creates a reminder plan and reschedules notifications', async () => {
  const tree = await createApp();

  await press(tree, 'Reminders tab');
  expect(renderedText(tree)).toContain('No reminders yet');

  await press(tree, 'Create a new reminder');
  expect(renderedText(tree)).toContain('How often?');

  mockGetReminderPlans.mockImplementation(async () => [savedPlan]);
  mockRescheduleReminders.mockClear();

  await press(tree, 'Save reminder');

  expect(mockEnsurePermission).toHaveBeenCalled();
  expect(mockSaveReminderPlan).toHaveBeenCalledWith(
    expect.objectContaining({
      intervalMinutes: 60,
      startTime: '09:00',
      endTime: '17:00',
      mode: 'random',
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
