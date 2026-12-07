import type {DailyWorkoutPlan, Exercise} from '../src/models';
import {summarizePlannedMuscles} from '../src/services/dailyPlans';

const exercises: Exercise[] = [
  {
    id: 'push',
    name: 'Push',
    description: '',
    steps: [],
    durationMinutes: 1,
    muscleGroups: ['chest', 'triceps'],
    createdAt: '',
    updatedAt: '',
  },
];
const plan: DailyWorkoutPlan = {
  id: 'plan',
  label: 'Today',
  dateKey: '2026-10-07',
  enabled: true,
  startTime: '09:00',
  endTime: '17:00',
  reminderIntervalMinutes: 60,
  exercises: [{exerciseId: 'push', order: 0, durationSeconds: 60}],
  createdAt: '',
  updatedAt: '',
};

it.each([
  ['old recurring', {dateKey: '2026-10-06', recurrence: 'daily'}, 1],
  ['recurring starts today', {recurrence: 'daily'}, 1],
  ['future recurring', {dateKey: '2026-10-08', recurrence: 'daily'}, 0],
  ['disabled', {enabled: false}, 0],
  ['disabled recurring', {enabled: false, recurrence: 'daily'}, 0],
  ['old one-time', {dateKey: '2026-10-06', recurrence: 'once'}, 0],
  ['old legacy', {dateKey: '2026-10-06'}, 0],
  ['future one-time', {dateKey: '2026-10-08'}, 0],
  ['empty', {exercises: []}, 0],
  [
    'missing exercise',
    {exercises: [{exerciseId: 'deleted', order: 0, durationSeconds: 60}]},
    0,
  ],
] as Array<[string, Partial<DailyWorkoutPlan>, number]>)(
  '%s plan date rules',
  (_label, changes, expected) => {
    expect(
      summarizePlannedMuscles([{...plan, ...changes}], exercises, '2026-10-07')
        .chest,
    ).toBe(expected);
  },
);

it('expands full-body plans exactly like worked sessions without inventing cardio or mobility', () => {
  const counts = summarizePlannedMuscles(
    [plan],
    [{...exercises[0], muscleGroups: ['full_body', 'chest']}],
    '2026-10-07',
  );
  expect(counts.chest).toBe(1);
  expect(counts.forearms).toBe(1);
  expect(counts.adductors).toBe(1);
  expect(counts.abductors).toBe(1);
  expect(counts.full_body).toBe(1);
  expect(counts.cardio).toBe(0);
  expect(counts.mobility).toBe(0);
});

it('summarizes the selected muscles in an enabled plan for today', () => {
  const counts = summarizePlannedMuscles([plan], exercises, '2026-10-07');
  expect(counts.chest).toBe(1);
  expect(counts.triceps).toBe(1);
  expect(counts.back).toBe(0);
});
