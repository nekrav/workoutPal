import {
  appendMuscleExercise,
  matchingExercises,
  parseWeeklyFocus,
  weekFocusKey,
  planningDates,
} from '../src/services/musclePlanning';
import type {DailyWorkoutPlan, Exercise} from '../src/models';
const exercise = {
  id: 'new',
  name: 'Push up',
  durationMinutes: 3,
  muscleGroups: ['chest'],
} as Exercise;
const plan = {
  id: 'p',
  dateKey: '2026-10-19',
  label: 'Existing',
  startTime: '10:00',
  endTime: '16:00',
  reminderIntervalMinutes: 45,
  enabled: true,
  recurrence: 'once',
  notificationSound: 'silent',
  exercises: [{exerciseId: 'old', durationSeconds: 120, sets: 3, order: 0}],
  createdAt: '',
  updatedAt: '',
} as DailyWorkoutPlan;
it('appends without replacing existing exercises or reminder settings', () => {
  const result = appendMuscleExercise([plan], exercise, '2026-10-19');
  expect(result.exercises).toEqual([
    ...plan.exercises,
    {exerciseId: 'new', durationSeconds: 180, sets: 1, order: 1},
  ]);
  expect(result).toMatchObject({
    id: 'p',
    label: 'Existing',
    startTime: '10:00',
    notificationSound: 'silent',
  });
  expect(plan.exercises).toHaveLength(1);
});
it('does not duplicate an exercise', () => {
  expect(() =>
    appendMuscleExercise([plan], {...exercise, id: 'old'}, plan.dateKey),
  ).toThrow('already');
});
it('copies an inherited repeating plan into a one-day addition', () => {
  const result = appendMuscleExercise(
    [{...plan, recurrence: 'daily'}],
    exercise,
    '2026-10-20',
  );
  expect(result.id).toBeUndefined();
  expect(result.recurrence).toBe('once');
  expect(result.dateKey).toBe('2026-10-20');
  expect(result.exercises).toHaveLength(2);
});
it('creates a day plan when no plan exists', () => {
  expect(appendMuscleExercise([], exercise, '2026-10-20')).toMatchObject({
    dateKey: '2026-10-20',
    recurrence: 'once',
    exercises: [{exerciseId: 'new'}],
  });
});
it('matches body part and full-body exercises but not unrelated ones', () => {
  expect(
    matchingExercises(
      [
        exercise,
        {...exercise, id: 'back', muscleGroups: ['back']},
        {...exercise, id: 'all', muscleGroups: ['full_body']},
      ],
      'chest',
    ).map(x => x.id),
  ).toEqual(['new', 'all']);
});
it('stores focus per local Monday-start week and validates saved data', () => {
  expect(weekFocusKey('2026-10-25')).toBe(weekFocusKey('2026-10-19'));
  expect(weekFocusKey('2026-10-26')).not.toBe(weekFocusKey('2026-10-19'));
  expect(parseWeeklyFocus('["chest","invalid","chest"]')).toEqual(['chest']);
  expect(parseWeeklyFocus('bad')).toEqual([]);
  expect(planningDates('2026-12-31')).toHaveLength(7);
  expect(planningDates('2026-12-31')[1]).toBe('2027-01-01');
});
