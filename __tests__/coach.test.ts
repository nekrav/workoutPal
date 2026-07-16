/**
 * @format
 */

import type {DailyWorkoutPlan, Exercise} from '../src/models';
import {buildAdaptiveWeeklyPlan, buildTodaysCoach} from '../src/services/coach';

const exercise = (
  id: string,
  name: string,
  muscleGroups: Exercise['muscleGroups'],
  durationMinutes = 5,
): Exercise => ({
  id,
  name,
  description: `${name} description`,
  steps: [],
  durationMinutes,
  muscleGroups,
  equipment: ['bodyweight'],
  createdAt: '2026-07-10T00:00:00.000Z',
  updatedAt: '2026-07-10T00:00:00.000Z',
});

const exercises: Exercise[] = [
  exercise('push', 'Incline Push-Up', ['chest', 'shoulders', 'triceps']),
  exercise('squat', 'Bodyweight Squat', ['quadriceps', 'glutes', 'hamstrings']),
  exercise('deadbug', 'Dead Bug', ['core', 'hip_flexors'], 3),
  exercise('march', 'March in Place', ['cardio', 'calves'], 4),
  exercise('stretch', 'Hip Flexor Stretch', ['mobility', 'hip_flexors'], 2),
  exercise('jump', 'Jump Squat', ['quadriceps', 'glutes', 'cardio'], 5),
];

const todayPlan: DailyWorkoutPlan = {
  id: 'daily_1',
  dateKey: '2026-07-12',
  label: 'Desk strength',
  startTime: '09:00',
  endTime: '17:00',
  reminderIntervalMinutes: 120,
  enabled: true,
  exercises: [
    {exerciseId: 'push', durationSeconds: 240, order: 0},
    {exerciseId: 'squat', durationSeconds: 300, order: 1},
  ],
  createdAt: '2026-07-12T00:00:00.000Z',
  updatedAt: '2026-07-12T00:00:00.000Z',
};

describe('Today’s Coach', () => {
  it('picks the next exercise from today’s saved plan', () => {
    const coach = buildTodaysCoach({
      todayKey: '2026-07-12',
      dailyGoal: 3,
      todayCompleted: 1,
      exercises,
      dailyPlans: [todayPlan],
      recentSessions: [],
    });

    expect(coach.exercise?.id).toBe('squat');
    expect(coach.durationSeconds).toBe(300);
    expect(coach.remainingSessions).toBe(2);
    expect(coach.planLabel).toBe('Desk strength');
  });

  it('falls back to a short recovery pick when the daily goal is already met', () => {
    const coach = buildTodaysCoach({
      todayKey: '2026-07-12',
      dailyGoal: 2,
      todayCompleted: 2,
      exercises,
      dailyPlans: [todayPlan],
      recentSessions: [],
    });

    expect(coach.remainingSessions).toBe(0);
    expect(coach.durationSeconds).toBe(120);
    expect(coach.exercise?.muscleGroups).toContain('mobility');
  });

  it('uses recovery mode when recent quits show the plan is too hard', () => {
    const stopped = {
      exerciseId: 'push',
      exerciseName: 'Incline Push-Up',
      plannedSeconds: 240,
      actualSeconds: 30,
      xp: 0,
      score: 0,
      status: 'stopped' as const,
      startedAt: '2026-07-12T08:00:00.000Z',
      completedAt: '2026-07-12T08:00:30.000Z',
      logDate: '2026-07-12',
    };
    const coach = buildTodaysCoach({
      todayKey: '2026-07-12',
      dailyGoal: 3,
      todayCompleted: 0,
      exercises,
      dailyPlans: [todayPlan],
      recentSessions: [
        {...stopped, id: 'stop_1'},
        {...stopped, id: 'stop_2', exerciseId: 'squat'},
      ],
    });

    expect(coach.planLabel).toBe('Recovery pick');
    expect(coach.durationSeconds).toBe(120);
    expect(coach.exercise?.muscleGroups).toContain('mobility');
  });
});

describe('adaptive weekly plan', () => {
  it('builds seven enabled daily plans from today forward', () => {
    const plans = buildAdaptiveWeeklyPlan({
      todayKey: '2026-07-12',
      exercises,
      existingPlans: [],
      recentSessions: [],
      dayActivity: [],
    });

    expect(plans).toHaveLength(7);
    expect(plans[0].dateKey).toBe('2026-07-12');
    expect(plans[6].dateKey).toBe('2026-07-18');
    expect(plans.every(plan => plan.enabled && plan.exercises.length > 0)).toBe(
      true,
    );
  });

  it('uses easier catch-up when yesterday was missed', () => {
    const plans = buildAdaptiveWeeklyPlan({
      todayKey: '2026-07-12',
      exercises,
      existingPlans: [],
      recentSessions: [],
      dayActivity: [
        {
          logDate: '2026-07-11',
          completedCount: 0,
          xp: 0,
          score: 0,
          activeSeconds: 0,
        },
      ],
    });

    expect(plans[0].label).toBe('Adaptive catch-up');
    expect(plans[0].exercises[0].durationSeconds).toBeLessThanOrEqual(180);
  });

  it('respects limitations, workout days, reminder time, and available minutes', () => {
    const plans = buildAdaptiveWeeklyPlan({
      todayKey: '2026-07-12',
      exercises,
      existingPlans: [],
      recentSessions: [],
      dayActivity: [],
      onboardingAssessment: {
        goal: 'reduce_back_pain',
        level: 'beginner',
        timeAvailability: 2,
        equipment: ['none'],
        limitations: ['knees'],
        workoutDays: [1, 3, 5],
        reminderTime: '10:30',
        completedAt: '2026-07-12T00:00:00.000Z',
      },
    });

    expect(plans[0].label).toBe('Recovery reset');
    expect(plans.every(plan => plan.startTime === '10:30')).toBe(true);
    expect(
      plans
        .flatMap(plan => plan.exercises)
        .every(item => item.durationSeconds <= 120),
    ).toBe(true);
    expect(
      plans
        .flatMap(plan => plan.exercises)
        .some(item => item.exerciseId === 'jump'),
    ).toBe(false);
  });

  it('progresses duration after crushing recent goals', () => {
    const plans = buildAdaptiveWeeklyPlan({
      todayKey: '2026-07-12',
      exercises,
      existingPlans: [],
      recentSessions: [],
      dayActivity: [
        {
          logDate: '2026-07-11',
          completedCount: 5,
          xp: 50,
          score: 50,
          activeSeconds: 600,
        },
      ],
    });

    expect(plans[0].label).toMatch(/^Progressive/);
    expect(plans[0].exercises[0].durationSeconds).toBe(360);
  });
});
