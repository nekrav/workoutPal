import {
  buildWorkoutDayDetail,
  buildWorkoutHistoryCalendar,
} from '../src/services/workoutHistory';

const session = {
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

it('builds a 4-week workout calendar ending today', () => {
  const days = buildWorkoutHistoryCalendar({
    todayKey: '2026-07-12',
    dailyGoal: 2,
    dayActivity: [
      {
        logDate: '2026-07-10',
        completedCount: 2,
        xp: 20,
        score: 30,
        activeSeconds: 180,
      },
    ],
  });

  expect(days).toHaveLength(28);
  expect(days[0].dateKey).toBe('2026-06-15');
  expect(days[27]).toMatchObject({dateKey: '2026-07-12', isToday: true});
  expect(days.find(day => day.dateKey === '2026-07-10')).toMatchObject({
    completedCount: 2,
    goalMet: true,
    xp: 20,
  });
});

it('summarizes a selected day and sorts sessions newest first', () => {
  const detail = buildWorkoutDayDetail({
    dateKey: '2026-07-10',
    dailyGoal: 2,
    dayActivity: [
      {
        logDate: '2026-07-10',
        completedCount: 1,
        xp: 20,
        score: 30,
        activeSeconds: 180,
      },
    ],
    recentSessions: [
      session,
      {
        ...session,
        id: 'session_2',
        status: 'stopped',
        completedAt: '2026-07-10T10:00:00.000Z',
        xp: 0,
      },
    ],
  });

  expect(detail).toMatchObject({
    dateKey: '2026-07-10',
    completedCount: 1,
    stoppedCount: 1,
    goalMet: false,
    activeSeconds: 180,
  });
  expect(detail.sessions.map(item => item.id)).toEqual([
    'session_2',
    'session_1',
  ]);
});
