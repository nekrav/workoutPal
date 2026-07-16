import type {Exercise} from '../src/models';
import {
  buildBadges,
  buildGamificationSummary,
  playerRank,
} from '../src/services/gamification';
import {
  enrichExerciseProgression,
  nextProgressionLabel,
} from '../src/services/exerciseProgression';

const baseExercise: Exercise = {
  id: 'exercise_bodyweight_push_up',
  name: 'Push-Up',
  description: 'Push from the floor.',
  steps: [],
  durationMinutes: 3,
  muscleGroups: ['chest'],
  equipment: ['bodyweight'],
  createdAt: '2026-07-12T00:00:00.000Z',
  updatedAt: '2026-07-12T00:00:00.000Z',
};

it('adds progression metadata to known exercises', () => {
  const enriched = enrichExerciseProgression(baseExercise);
  expect(enriched.difficultyLevel).toBe('intermediate');
  expect(enriched.regressionId).toBe('exercise_bodyweight_incline_push_up');
  expect(enriched.progressionId).toBe('exercise_bodyweight_decline_push_up');
});

it('resolves the next progression label', () => {
  const enriched = enrichExerciseProgression(baseExercise);
  const next = enrichExerciseProgression({
    ...baseExercise,
    id: 'exercise_bodyweight_decline_push_up',
    name: 'Decline Push-Up',
  });
  expect(nextProgressionLabel(enriched, [enriched, next])).toBe(
    'Decline Push-Up',
  );
});

it('computes player rank, badges, quests, and shield state', () => {
  expect(playerRank(0).level).toBe(1);
  expect(playerRank(250).level).toBeGreaterThan(1);
  expect(
    buildBadges({
      streak: 7,
      totalSessions: 10,
      totalMinutes: 60,
      totalXp: 500,
    }).every(badge => badge.unlocked),
  ).toBe(true);

  const summary = buildGamificationSummary({
    streak: 2,
    totalXp: 120,
    totalSessions: 4,
    totalMinutes: 16,
    todayCompleted: 2,
    dailyGoal: 3,
    recentSessions: [
      {
        id: 's1',
        exerciseId: 'push',
        exerciseName: 'Push-Up',
        plannedSeconds: 120,
        actualSeconds: 300,
        xp: 20,
        score: 50,
        status: 'completed',
        startedAt: '2026-07-12T10:00:00.000Z',
        completedAt: '2026-07-12T10:05:00.000Z',
        logDate: '2026-07-12',
      },
    ],
    dayActivity: Array.from({length: 5}, (_, index) => ({
      logDate: `2026-07-${String(index + 1).padStart(2, '0')}`,
      completedCount: 1,
      xp: 10,
      score: 10,
      activeSeconds: 60,
    })),
  });

  expect(summary.quests[1].complete).toBe(true);
  expect(summary.streakShield.available).toBe(1);
});
