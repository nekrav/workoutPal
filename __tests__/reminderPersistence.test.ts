import {
  getWeeklyFocusSettings,
  getReminderPlans,
  initializeDatabase,
  saveReminderPlan,
} from '../src/database/workoutDatabase';

const mockRows: Record<string, unknown>[] = [];
const mockExecute = jest.fn(async (sql: string, _params?: unknown[]) => [
  {
    rows: {
      length: sql.startsWith('SELECT') ? mockRows.length : 0,
      item: (index: number) => mockRows[index],
    },
  },
]);
jest.mock('react-native-sqlite-storage', () => ({
  __esModule: true,
  default: {
    enablePromise: jest.fn(),
    openDatabase: async () => ({executeSql: mockExecute}),
  },
}));
beforeEach(() => {
  mockRows.length = 0;
  mockExecute.mockClear();
});
const legacyRow = {
  id: 'old',
  label: 'Break',
  interval_minutes: 60,
  start_time: '09:00',
  end_time: '17:00',
  days_json: '[1,2]',
  mode: 'exercise',
  exercise_id: 'a',
  enabled: 0,
  created_at: '2026-01-01T08:00:00.000Z',
  updated_at: '2026-01-01T08:00:00.000Z',
};

it('exports only weekly focus settings for sync, never auth settings', async () => {
  mockRows.push(
    {key: 'weeklyMuscleFocus.v1.2026-10-19', value: '["chest"]'},
    {key: 'auth.token', value: 'not-for-sync'},
  );
  await expect(getWeeklyFocusSettings()).resolves.toEqual([
    {weekStart: '2026-10-19', muscleGroups: ['chest']},
  ]);
  expect(mockExecute).toHaveBeenCalledWith(
    expect.stringContaining('WHERE key LIKE'),
    ['weeklyMuscleFocus.v1.%'],
  );
});

it('migrates existing reminder tables with a nullable list, leaving old semantics intact', async () => {
  await initializeDatabase();
  expect(mockExecute).toHaveBeenCalledWith(
    'ALTER TABLE reminder_plans ADD COLUMN exercise_ids_json TEXT;',
  );
});

it('decodes persisted ordered lists and retains legacy single/random records', async () => {
  mockRows.push(
    legacyRow,
    {...legacyRow, id: 'random', mode: 'random', exercise_id: null},
    {...legacyRow, id: 'list', mode: 'ordered', exercise_ids_json: '["b","a"]'},
  );
  const plans = await getReminderPlans();
  expect(plans[0]).toMatchObject({
    mode: 'exercise',
    exerciseId: 'a',
    exerciseIds: undefined,
    enabled: false,
  });
  expect(plans[1]).toMatchObject({mode: 'random', exerciseIds: undefined});
  expect(plans[2]).toMatchObject({mode: 'ordered', exerciseIds: ['b', 'a']});
});

it('writes list order and mode and preserves creation time when editing', async () => {
  mockRows.push(legacyRow);
  const saved = await saveReminderPlan({
    id: 'old',
    label: 'Edit',
    intervalMinutes: 60,
    startTime: '09:00',
    endTime: '17:00',
    days: [1, 2],
    mode: 'ordered',
    exerciseIds: ['b', 'a'],
    enabled: false,
  });
  expect(saved.createdAt).toBe(legacyRow.created_at);
  const write = mockExecute.mock.calls.find(([sql]) =>
    sql.includes('INSERT OR REPLACE INTO reminder_plans'),
  )!;
  expect(write[0]).toContain('exercise_ids_json');
  expect(write[1]).toContain('["b","a"]');
  expect(write[1]).toContain('ordered');
});
