import type {
  DailyWorkoutPlan,
  Exercise,
  MuscleActivityCounts,
  MuscleGroup,
} from '../models';

export type DailyPlanOccurrence = {
  at: Date;
  exerciseId: string;
  durationSeconds: number;
  slotIndex: number;
};

const ALL_MUSCLE_GROUPS: MuscleGroup[] = [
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

const FULL_BODY_REGIONS: MuscleGroup[] = [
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
];

function timeParts(value: string): [number, number] | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours <= 23 && minutes <= 59 ? [hours, minutes] : null;
}

function dateParts(value: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function shuffledSetOrder(
  exercises: DailyWorkoutPlan['exercises'],
  random: () => number,
): DailyWorkoutPlan['exercises'] {
  const pool = exercises.flatMap(exercise =>
    Array.from(
      {length: Math.max(1, Math.round(exercise.sets ?? 1))},
      () => exercise,
    ),
  );

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [pool[index], pool[target]] = [pool[target], pool[index]];
  }

  return pool;
}

/** Builds upcoming reminder slots, respecting sets and optional daily recurrence. */
export function computeDailyPlanOccurrences(
  plan: DailyWorkoutPlan,
  from: Date,
  maxCount = 24,
  random: () => number = Math.random,
): DailyPlanOccurrence[] {
  const start = timeParts(plan.startTime);
  const end = timeParts(plan.endTime);
  const exercises = [...plan.exercises].sort((a, b) => a.order - b.order);

  if (
    !plan.enabled ||
    !dateParts(plan.dateKey) ||
    !start ||
    !end ||
    exercises.length === 0 ||
    maxCount <= 0
  ) {
    return [];
  }

  const intervalMs = Math.max(15, plan.reminderIntervalMinutes) * 60 * 1000;
  const occurrences: DailyPlanOccurrence[] = [];
  const usesExplicitSets = exercises.some(item => item.sets !== undefined);
  const firstDate = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate(),
  );

  for (
    let dayOffset = 0;
    dayOffset < 31 && occurrences.length < maxCount;
    dayOffset += 1
  ) {
    const targetDate = new Date(firstDate);
    targetDate.setDate(firstDate.getDate() + dayOffset);
    const targetKey = localDateKey(targetDate);
    const isScheduledDate =
      plan.recurrence === 'daily'
        ? targetKey >= plan.dateKey
        : targetKey === plan.dateKey;

    if (!isScheduledDate) {
      continue;
    }

    const startAt = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      start[0],
      start[1],
      0,
      0,
    );
    const endAt = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      end[0],
      end[1],
      0,
      0,
    );
    if (endAt.getTime() < startAt.getTime()) {
      continue;
    }

    const setOrder = usesExplicitSets
      ? shuffledSetOrder(exercises, random)
      : exercises;
    let slotIndex = 0;

    for (
      let timestamp = startAt.getTime();
      timestamp <= endAt.getTime() && occurrences.length < maxCount;
      timestamp += intervalMs
    ) {
      if (usesExplicitSets && slotIndex >= setOrder.length) {
        break;
      }
      const exercise = setOrder[slotIndex % setOrder.length];
      if (timestamp > from.getTime()) {
        occurrences.push({
          at: new Date(timestamp),
          exerciseId: exercise.exerciseId,
          durationSeconds: Math.max(30, exercise.durationSeconds),
          slotIndex,
        });
      }
      slotIndex += 1;
    }

    if (plan.recurrence !== 'daily') {
      break;
    }
  }

  return occurrences;
}

/** Selected exercise targets, not a promise that a reminder will be completed. */
export function summarizePlannedMuscles(
  plans: DailyWorkoutPlan[],
  exercises: Exercise[],
  todayKey: string,
): MuscleActivityCounts {
  return summarizeMuscleActivity(
    plans
      .filter(
        plan =>
          plan.enabled &&
          (plan.recurrence === 'daily'
            ? plan.dateKey <= todayKey
            : plan.dateKey === todayKey),
      )
      .flatMap(plan => plan.exercises)
      .flatMap(item => {
        const exercise = exercises.find(
          candidate => candidate.id === item.exerciseId,
        );
        return exercise ? [exercise] : [];
      }),
  );
}

/** Counts completed sessions by targeted region; full-body sessions light every anatomical region. */
export function summarizeMuscleActivity(
  sessions: Array<{muscleGroups: MuscleGroup[]}>,
): MuscleActivityCounts {
  const counts = Object.fromEntries(
    ALL_MUSCLE_GROUPS.map(group => [group, 0]),
  ) as MuscleActivityCounts;

  sessions.forEach(session => {
    const unique = new Set(session.muscleGroups);
    if (unique.has('full_body')) {
      FULL_BODY_REGIONS.forEach(group => unique.add(group));
    }
    unique.forEach(group => {
      counts[group] += 1;
    });
  });

  return counts;
}
