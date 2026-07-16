/**
 * @format
 */

import type {DailyWorkoutPlan} from '../src/models';
import {
  computeDailyPlanOccurrences,
  summarizeMuscleActivity,
} from '../src/services/dailyPlans';

const plan: DailyWorkoutPlan = {
  id: 'daily_1',
  dateKey: '2026-07-10',
  label: 'Friday reset',
  startTime: '09:00',
  endTime: '12:00',
  reminderIntervalMinutes: 60,
  enabled: true,
  exercises: [
    {exerciseId: 'push', durationSeconds: 180, order: 0},
    {exerciseId: 'squat', durationSeconds: 300, order: 1},
  ],
  createdAt: '2026-07-09T10:00:00.000Z',
  updatedAt: '2026-07-09T10:00:00.000Z',
};

describe('daily workout plan scheduling', () => {
  it('cycles selected exercises across the configured day window', () => {
    const occurrences = computeDailyPlanOccurrences(
      plan,
      new Date(2026, 6, 10, 8, 0),
    );

    expect(
      occurrences.map(item => ({
        hour: item.at.getHours(),
        exerciseId: item.exerciseId,
        durationSeconds: item.durationSeconds,
      })),
    ).toEqual([
      {hour: 9, exerciseId: 'push', durationSeconds: 180},
      {hour: 10, exerciseId: 'squat', durationSeconds: 300},
      {hour: 11, exerciseId: 'push', durationSeconds: 180},
      {hour: 12, exerciseId: 'squat', durationSeconds: 300},
    ]);
  });

  it('keeps the exercise rotation stable when earlier reminders have passed', () => {
    const occurrences = computeDailyPlanOccurrences(
      plan,
      new Date(2026, 6, 10, 10, 30),
    );

    expect(occurrences.map(item => item.exerciseId)).toEqual(['push', 'squat']);
    expect(occurrences.map(item => item.at.getHours())).toEqual([11, 12]);
  });

  it('randomizes the requested sets and stops after the daily set count', () => {
    const setPlan: DailyWorkoutPlan = {
      ...plan,
      endTime: '17:00',
      exercises: [
        {exerciseId: 'push', durationSeconds: 60, sets: 3, order: 0},
        {exerciseId: 'pull', durationSeconds: 90, sets: 2, order: 1},
      ],
    };
    const occurrences = computeDailyPlanOccurrences(
      setPlan,
      new Date(2026, 6, 10, 8, 0),
      24,
      () => 0,
    );

    expect(occurrences).toHaveLength(5);
    expect(occurrences.map(item => item.at.getHours())).toEqual([
      9, 10, 11, 12, 13,
    ]);
    expect(
      occurrences.reduce<Record<string, number>>((counts, item) => {
        counts[item.exerciseId] = (counts[item.exerciseId] ?? 0) + 1;
        return counts;
      }, {}),
    ).toEqual({push: 3, pull: 2});
  });

  it('schedules an every-day plan beyond its starting date', () => {
    const occurrences = computeDailyPlanOccurrences(
      {
        ...plan,
        recurrence: 'daily',
        exercises: [
          {exerciseId: 'push', durationSeconds: 60, sets: 1, order: 0},
        ],
      },
      new Date(2026, 6, 11, 8, 0),
      2,
      () => 0,
    );

    expect(occurrences).toHaveLength(2);
    expect(occurrences.map(item => item.at.getDate())).toEqual([11, 12]);
    expect(occurrences.map(item => item.at.getHours())).toEqual([9, 9]);
  });

  it('returns no reminders for another date, a disabled plan, or an empty plan', () => {
    expect(
      computeDailyPlanOccurrences(plan, new Date(2026, 6, 11, 8, 0)),
    ).toEqual([]);
    expect(
      computeDailyPlanOccurrences(
        {...plan, enabled: false},
        new Date(2026, 6, 10, 8, 0),
      ),
    ).toEqual([]);
    expect(
      computeDailyPlanOccurrences(
        {...plan, exercises: []},
        new Date(2026, 6, 10, 8, 0),
      ),
    ).toEqual([]);
  });
});

describe('muscle activity summary', () => {
  it('counts each completed session once for every targeted muscle', () => {
    const summary = summarizeMuscleActivity([
      {muscleGroups: ['chest', 'shoulders', 'triceps']},
      {muscleGroups: ['chest', 'core']},
    ]);

    expect(summary.chest).toBe(2);
    expect(summary.shoulders).toBe(1);
    expect(summary.triceps).toBe(1);
    expect(summary.core).toBe(1);
    expect(summary.calves).toBe(0);
  });

  it('projects full-body sessions onto each major anatomical region', () => {
    const summary = summarizeMuscleActivity([
      {muscleGroups: ['full_body']},
      {muscleGroups: ['mobility']},
    ]);

    expect(summary.chest).toBe(1);
    expect(summary.back).toBe(1);
    expect(summary.biceps).toBe(1);
    expect(summary.core).toBe(1);
    expect(summary.glutes).toBe(1);
    expect(summary.quadriceps).toBe(1);
    expect(summary.hamstrings).toBe(1);
    expect(summary.calves).toBe(1);
    expect(summary.mobility).toBe(1);
    expect(summary.full_body).toBe(1);
  });
});
