import type {
  DailyWorkoutPlan,
  Exercise,
  MuscleGroup,
  NewDailyWorkoutPlan,
} from '../models';
import {toLocalDateKey} from './stats';
export const planningMuscles: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
  'hip_flexors',
  'adductors',
  'abductors',
  'forearms',
  'mobility',
  'cardio',
  'full_body',
];
function dateAtNoon(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function planningDates(today: string): string[] {
  return Array.from({length: 7}, (_, i) => {
    const date = dateAtNoon(today);
    date.setDate(date.getDate() + i);
    return toLocalDateKey(date);
  });
}
export function weekFocusKey(day: string): string {
  const date = dateAtNoon(day);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return `weeklyMuscleFocus.v1.${toLocalDateKey(date)}`;
}
export function parseWeeklyFocus(raw: string | null): MuscleGroup[] {
  try {
    const value = JSON.parse(raw ?? '[]');
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter((x): x is MuscleGroup => planningMuscles.includes(x)),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
export function matchingExercises(
  exercises: Exercise[],
  group: MuscleGroup,
): Exercise[] {
  return exercises.filter(
    exercise =>
      exercise.muscleGroups.includes(group) ||
      (!['mobility', 'cardio', 'full_body'].includes(group) &&
        exercise.muscleGroups.includes('full_body')),
  );
}
export function planForDay(
  plans: DailyWorkoutPlan[],
  day: string,
): DailyWorkoutPlan | undefined {
  return (
    plans.find(plan => plan.dateKey === day) ??
    [...plans]
      .filter(plan => plan.recurrence === 'daily' && plan.dateKey <= day)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0]
  );
}
export function appendMuscleExercise(
  plans: DailyWorkoutPlan[],
  exercise: Exercise,
  day: string,
): NewDailyWorkoutPlan & {id?: string} {
  const existing = planForDay(plans, day);
  if (existing?.exercises.some(item => item.exerciseId === exercise.id)) {
    throw new Error('This exercise is already in that day’s plan.');
  }
  const items = [...(existing?.exercises ?? [])]
    .sort((a, b) => a.order - b.order)
    .map((item, order) => ({...item, order}));
  return {
    id: existing?.dateKey === day ? existing.id : undefined,
    dateKey: day,
    label: existing?.label ?? 'My movement plan',
    startTime: existing?.startTime ?? '09:00',
    endTime: existing?.endTime ?? '17:00',
    reminderIntervalMinutes: existing?.reminderIntervalMinutes ?? 60,
    recurrence:
      existing?.dateKey === day ? existing.recurrence ?? 'once' : 'once',
    notificationSound: existing?.notificationSound ?? 'default',
    enabled: existing?.enabled ?? true,
    exercises: [
      ...items,
      {
        exerciseId: exercise.id,
        durationSeconds: Math.max(60, exercise.durationMinutes * 60),
        sets: 1,
        order: items.length,
      },
    ],
  };
}
