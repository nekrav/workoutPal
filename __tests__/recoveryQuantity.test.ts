const mockRows: Record<string, unknown>[] = [];
const mockExecute = jest.fn(async (_sql: string, _params?: unknown[]) => [
  {rows: {length: mockRows.length, item: (i: number) => mockRows[i]}},
]);
jest.mock('react-native-sqlite-storage', () => ({
  __esModule: true,
  default: {
    enablePromise: jest.fn(),
    openDatabase: async () => ({executeSql: mockExecute}),
  },
}));
import {
  initializeDatabase,
  saveRecoveryCheckIn,
  getCompletedSessionsForDate,
  getRecentSessions,
} from '../src/database/workoutDatabase';
beforeEach(() => {
  mockRows.length = 0;
  mockExecute.mockClear();
});
it('migrates and persists optional recovery quantity', async () => {
  await initializeDatabase();
  expect(mockExecute).toHaveBeenCalledWith(
    'ALTER TABLE recovery_checkins ADD COLUMN quantity INTEGER;',
  );
  await saveRecoveryCheckIn({
    sessionId: 's',
    exerciseId: 'e',
    painLevel: 'none',
    energyLevel: 'same',
    quantity: 24,
  });
  expect(mockExecute).toHaveBeenCalledWith(
    expect.stringContaining('quantity'),
    expect.arrayContaining([24]),
  );
});
it('loads all completed sessions for the selected local day with their quantity', async () => {
  mockRows.push({
    id: 's',
    exercise_id: 'e',
    exercise_name: 'Push-Up',
    quantity: 24,
    status: 'completed',
    actual_seconds: 90,
  });
  const rows = await getCompletedSessionsForDate('2026-10-20');
  expect(rows[0].quantity).toBe(24);
  expect(mockExecute).toHaveBeenCalledWith(
    expect.stringContaining("session_logs.status = 'completed'"),
    ['2026-10-20'],
  );
  expect(mockExecute.mock.calls[0][0]).not.toContain('LIMIT');
  expect((await getRecentSessions())[0].quantity).toBe(24);
});
