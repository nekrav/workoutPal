import type {
  DailyWorkoutPlan,
  DayActivity,
  Exercise,
  LimitationOption,
  MuscleGroup,
  NewDailyWorkoutPlan,
  OnboardingAssessment,
  SessionLog,
} from '../models';
import {toLocalDateKey} from './stats';

export type CoachRecommendation = {
  exercise: Exercise | null;
  durationSeconds: number;
  title: string;
  subtitle: string;
  reason: string;
  remainingSessions: number;
  planLabel: string;
};

type CoachInputs = {
  todayKey: string;
  dailyGoal: number;
  todayCompleted: number;
  exercises: Exercise[];
  dailyPlans: DailyWorkoutPlan[];
  recentSessions: SessionLog[];
  onboardingAssessment?: OnboardingAssessment | null;
  recoveryCheckIn?: RecoveryCheckIn | null;
};

type AdaptivePlanInputs = {
  todayKey: string;
  exercises: Exercise[];
  dayActivity: DayActivity[];
  recentSessions: SessionLog[];
  existingPlans: DailyWorkoutPlan[];
  onboardingAssessment?: OnboardingAssessment | null;
  recoveryCheckIn?: RecoveryCheckIn | null;
};

export type RecoveryCheckIn = {
  energyLevel: 'low' | 'okay' | 'high';
  sorenessLevel: 0 | 1 | 2 | 3 | 4 | 5;
  painAreas: LimitationOption[];
  note?: string;
  completedAt: string;
};

type PlanFocus = 'strength' | 'mobility' | 'cardio' | 'recovery' | 'catchup';

const LOWER_GROUPS: MuscleGroup[] = [
  'quadriceps',
  'glutes',
  'hamstrings',
  'calves',
  'core',
];

const UPPER_GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'triceps',
  'biceps',
  'core',
];

const MOBILITY_GROUPS: MuscleGroup[] = [
  'mobility',
  'hip_flexors',
  'back',
  'forearms',
];
const CARDIO_GROUPS: MuscleGroup[] = ['cardio', 'full_body', 'calves', 'core'];
const HIGH_IMPACT_WORDS = [
  'jump',
  'burpee',
  'pistol',
  'shrimp',
  'archer',
  'planche',
];

const LIMITATION_GROUP_AVOID: Record<LimitationOption, MuscleGroup[]> = {
  knees: ['quadriceps', 'glutes', 'calves', 'cardio'],
  lower_back: ['back', 'core', 'glutes', 'hamstrings'],
  shoulders: ['shoulders', 'chest', 'triceps'],
  wrists: ['forearms', 'chest', 'shoulders', 'triceps'],
};

const LIMITATION_WORD_AVOID: Record<LimitationOption, string[]> = {
  knees: ['jump', 'squat', 'lunge', 'pistol', 'shrimp'],
  lower_back: ['superman', 'burpee', 'hinge', 'twist'],
  shoulders: ['push-up', 'plank', 'pike', 'dip'],
  wrists: ['push-up', 'plank', 'bear', 'crawl'],
};

function dateAtNoon(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function addDays(dateKey: string, offset: number): string {
  const date = dateAtNoon(dateKey);
  date.setDate(date.getDate() + offset);
  return toLocalDateKey(date);
}

function activityFor(
  dayActivity: DayActivity[],
  dateKey: string,
): DayActivity | null {
  return dayActivity.find(day => day.logDate === dateKey) ?? null;
}

function completedRecentDays(
  dayActivity: DayActivity[],
  todayKey: string,
): number {
  let count = 0;
  for (let offset = 0; offset > -7; offset -= 1) {
    const day = activityFor(dayActivity, addDays(todayKey, offset));
    if (!day || day.completedCount === 0) {
      break;
    }
    count += 1;
  }
  return count;
}

function recentStopCount(recentSessions: SessionLog[]): number {
  return recentSessions.slice(0, 5).filter(item => item.status === 'stopped')
    .length;
}

function exerciseById(exercises: Exercise[], id: string): Exercise | null {
  return exercises.find(item => item.id === id) ?? null;
}

function hasAnyGroup(exercise: Exercise, groups: MuscleGroup[]): boolean {
  return exercise.muscleGroups.some(group => groups.includes(group));
}

function isHighImpact(exercise: Exercise): boolean {
  const name = exercise.name.toLowerCase();
  return HIGH_IMPACT_WORDS.some(word => name.includes(word));
}

function limitationsFromInputs(input: {
  onboardingAssessment?: OnboardingAssessment | null;
  recoveryCheckIn?: RecoveryCheckIn | null;
}): LimitationOption[] {
  return Array.from(
    new Set([
      ...(input.onboardingAssessment?.limitations ?? []),
      ...(input.recoveryCheckIn?.painAreas ?? []),
    ]),
  );
}

function groupsAvoidedByLimitations(
  limitations: LimitationOption[],
): MuscleGroup[] {
  return Array.from(
    new Set(limitations.flatMap(item => LIMITATION_GROUP_AVOID[item])),
  );
}

function isBlockedByLimitation(
  exercise: Exercise,
  limitations: LimitationOption[],
): boolean {
  if (limitations.length === 0) {
    return false;
  }
  const name = exercise.name.toLowerCase();
  const notes = `${exercise.description} ${exercise.notes ?? ''}`.toLowerCase();
  return limitations.some(limitation => {
    const words = LIMITATION_WORD_AVOID[limitation];
    const groupBlocked = exercise.muscleGroups.some(group =>
      LIMITATION_GROUP_AVOID[limitation].includes(group),
    );
    const wordBlocked = words.some(word => name.includes(word));
    const contraindicated = exercise.contraindications?.some(item =>
      notes.includes(item.toLowerCase()),
    );
    return (
      wordBlocked || (groupBlocked && isHighImpact(exercise)) || contraindicated
    );
  });
}

function exercisePoolForAssessment(
  exercises: Exercise[],
  assessment?: OnboardingAssessment | null,
  recoveryCheckIn?: RecoveryCheckIn | null,
): Exercise[] {
  const limitations = limitationsFromInputs({
    onboardingAssessment: assessment,
    recoveryCheckIn,
  });
  const filtered = exercises.filter(exercise => {
    if (
      assessment?.level === 'beginner' &&
      exercise.difficultyLevel === 'advanced'
    ) {
      return false;
    }
    if (assessment?.equipment.includes('none') && exercise.equipment) {
      const needsGear = exercise.equipment.some(
        item =>
          !['bodyweight', 'none', 'chair', 'desk', 'wall'].includes(
            item.toLowerCase(),
          ),
      );
      if (needsGear) {
        return false;
      }
    }
    return !isBlockedByLimitation(exercise, limitations);
  });
  return filtered.length > 0 ? filtered : exercises;
}

function needsRecovery(input: {
  recoveryCheckIn?: RecoveryCheckIn | null;
  stopCount: number;
}): boolean {
  return (
    input.stopCount >= 2 ||
    input.recoveryCheckIn?.energyLevel === 'low' ||
    (input.recoveryCheckIn?.sorenessLevel ?? 0) >= 4 ||
    (input.recoveryCheckIn?.painAreas.length ?? 0) > 0
  );
}

function recentGroupLoad(
  recentSessions: SessionLog[],
  exercises: Exercise[],
): Record<MuscleGroup, number> {
  const counts = {} as Record<MuscleGroup, number>;
  recentSessions.slice(0, 8).forEach(session => {
    if (session.status !== 'completed') {
      return;
    }
    const exercise = exerciseById(exercises, session.exerciseId);
    exercise?.muscleGroups.forEach(group => {
      counts[group] = (counts[group] ?? 0) + 1;
    });
  });
  return counts;
}

function dominantLoadedGroups(
  recentSessions: SessionLog[],
  exercises: Exercise[],
): MuscleGroup[] {
  const loads = recentGroupLoad(recentSessions, exercises);
  return (Object.keys(loads) as MuscleGroup[]).filter(
    group => loads[group] >= 3,
  );
}

function scoreExercise(
  exercise: Exercise,
  targetGroups: MuscleGroup[],
  avoidGroups: MuscleGroup[],
  order: number,
): number {
  const targetHits = exercise.muscleGroups.filter(group =>
    targetGroups.includes(group),
  ).length;
  const avoidHits = exercise.muscleGroups.filter(group =>
    avoidGroups.includes(group),
  ).length;
  const durationPenalty = Math.abs(exercise.durationMinutes - 5) * 0.2;
  const impactPenalty = isHighImpact(exercise) ? 1.5 : 0;
  return (
    targetHits * 4 -
    avoidHits * 3 -
    durationPenalty -
    impactPenalty -
    order * 0.002
  );
}

function pickExercises(
  exercises: Exercise[],
  targetGroups: MuscleGroup[],
  avoidGroups: MuscleGroup[],
  count: number,
): Exercise[] {
  return exercises
    .map((exercise, order) => ({
      exercise,
      score: scoreExercise(exercise, targetGroups, avoidGroups, order),
    }))
    .filter(item => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.exercise.name.localeCompare(b.exercise.name),
    )
    .slice(0, count)
    .map(item => item.exercise);
}

function fallbackExercise(
  exercises: Exercise[],
  groups: MuscleGroup[],
): Exercise | null {
  return (
    exercises.find(exercise => hasAnyGroup(exercise, groups)) ??
    exercises[0] ??
    null
  );
}

function plannedExerciseForToday(
  inputs: CoachInputs,
): {exercise: Exercise; durationSeconds: number; label: string} | null {
  const plan = inputs.dailyPlans.find(item => item.dateKey === inputs.todayKey);
  if (!plan || plan.exercises.length === 0) {
    return null;
  }
  const safeExercises = exercisePoolForAssessment(
    inputs.exercises,
    inputs.onboardingAssessment,
    inputs.recoveryCheckIn,
  );
  const ordered = [...plan.exercises].sort((a, b) => a.order - b.order);
  const next = ordered[Math.min(inputs.todayCompleted, ordered.length - 1)];
  const exercise = exerciseById(safeExercises, next.exerciseId);
  return exercise
    ? {exercise, durationSeconds: next.durationSeconds, label: plan.label}
    : null;
}

export function buildTodaysCoach(inputs: CoachInputs): CoachRecommendation {
  const remaining = Math.max(0, inputs.dailyGoal - inputs.todayCompleted);
  const planned = plannedExerciseForToday(inputs);
  const safeExercises = exercisePoolForAssessment(
    inputs.exercises,
    inputs.onboardingAssessment,
    inputs.recoveryCheckIn,
  );
  const limitations = limitationsFromInputs(inputs);
  const avoidGroups = [
    ...dominantLoadedGroups(inputs.recentSessions, inputs.exercises),
    ...groupsAvoidedByLimitations(limitations),
  ];
  const recentStops = recentStopCount(inputs.recentSessions);
  const recovery = needsRecovery({
    recoveryCheckIn: inputs.recoveryCheckIn,
    stopCount: recentStops,
  });

  if (planned && remaining > 0 && !recovery) {
    return {
      exercise: planned.exercise,
      durationSeconds: planned.durationSeconds,
      title: 'Today’s Coach',
      subtitle:
        remaining === 1
          ? 'One session left today.'
          : `${remaining} sessions left today.`,
      reason: `Next from ${planned.label}. Balanced around your current day plan.`,
      remainingSessions: remaining,
      planLabel: planned.label,
    };
  }

  const targetGroups =
    remaining === 0 || recovery
      ? MOBILITY_GROUPS
      : [...MOBILITY_GROUPS, ...CARDIO_GROUPS];
  const exercise =
    pickExercises(safeExercises, targetGroups, avoidGroups, 1)[0] ??
    fallbackExercise(safeExercises, targetGroups);

  return {
    exercise,
    durationSeconds: remaining === 0 || recovery ? 120 : 240,
    title: 'Today’s Coach',
    subtitle:
      remaining === 0
        ? 'Goal done. Keep it light.'
        : recovery
        ? 'Body check says go lighter.'
        : 'Best quick move right now.',
    reason:
      limitations.length > 0
        ? 'Avoids your current limitations and keeps the streak safe.'
        : avoidGroups.length > 0
        ? 'Rotates away from recently loaded muscles and keeps the streak easy.'
        : 'Short desk-friendly movement based on your recent training.',
    remainingSessions: remaining,
    planLabel: recovery ? 'Recovery pick' : 'Coach pick',
  };
}

function focusForOffset(
  offset: number,
  dayActivity: DayActivity[],
  todayKey: string,
  recovery: boolean,
  assessment?: OnboardingAssessment | null,
): PlanFocus {
  if (recovery) {
    return 'recovery';
  }
  const dateKey = addDays(todayKey, offset);
  const weekday = dateAtNoon(dateKey).getDay();
  if (assessment && !assessment.workoutDays.includes(weekday)) {
    return 'recovery';
  }
  const yesterday = activityFor(dayActivity, addDays(todayKey, -1));
  if (offset === 0 && yesterday && yesterday.completedCount === 0) {
    return 'catchup';
  }
  if (offset === 6) {
    return 'recovery';
  }
  if ([0, 2, 4].includes(offset)) {
    return 'strength';
  }
  return offset === 5 ? 'cardio' : 'mobility';
}

function groupsForFocus(focus: PlanFocus, offset: number): MuscleGroup[] {
  if (focus === 'mobility' || focus === 'recovery') {
    return MOBILITY_GROUPS;
  }
  if (focus === 'cardio' || focus === 'catchup') {
    return CARDIO_GROUPS;
  }
  return offset % 4 === 0 ? LOWER_GROUPS : UPPER_GROUPS;
}

function labelForFocus(focus: PlanFocus, offset: number): string {
  if (focus === 'catchup') {
    return 'Adaptive catch-up';
  }
  if (focus === 'recovery') {
    return 'Recovery reset';
  }
  if (focus === 'cardio') {
    return 'Low-impact cardio';
  }
  if (focus === 'mobility') {
    return 'Desk mobility';
  }
  return offset % 4 === 0 ? 'Lower strength' : 'Upper strength';
}

function durationForFocus(
  focus: PlanFocus,
  completedStreak: number,
  stopCount: number,
  assessment?: OnboardingAssessment | null,
  crushedGoal = false,
): number {
  const base = focus === 'strength' ? 300 : focus === 'cardio' ? 240 : 180;
  const cap = Math.max(120, (assessment?.timeAvailability ?? 10) * 60);
  let duration = base;
  if (focus === 'recovery') {
    duration = 120;
  } else if (focus === 'catchup' || stopCount >= 2) {
    duration = Math.min(base, 180);
  } else if (completedStreak >= 3 || crushedGoal) {
    duration = base + 60;
  }
  return Math.min(duration, cap);
}

function recentlyCrushedGoal(
  dayActivity: DayActivity[],
  todayKey: string,
  assessment?: OnboardingAssessment | null,
): boolean {
  const expectedGoal = assessment?.level === 'advanced' ? 4 : 3;
  return [-1, -2, -3].some(offset => {
    const day = activityFor(dayActivity, addDays(todayKey, offset));
    return day ? day.completedCount >= expectedGoal + 2 : false;
  });
}

export function buildAdaptiveWeeklyPlan({
  todayKey,
  exercises,
  dayActivity,
  recentSessions,
  onboardingAssessment,
  recoveryCheckIn,
}: AdaptivePlanInputs): NewDailyWorkoutPlan[] {
  const safeExercises = exercisePoolForAssessment(
    exercises,
    onboardingAssessment,
    recoveryCheckIn,
  );
  const limitations = limitationsFromInputs({
    onboardingAssessment,
    recoveryCheckIn,
  });
  const avoidGroups = [
    ...dominantLoadedGroups(recentSessions, exercises),
    ...groupsAvoidedByLimitations(limitations),
  ];
  const stopCount = recentStopCount(recentSessions);
  const streak = completedRecentDays(dayActivity, todayKey);
  const crushedGoal = recentlyCrushedGoal(
    dayActivity,
    todayKey,
    onboardingAssessment,
  );
  const recovery = needsRecovery({recoveryCheckIn, stopCount});

  return Array.from({length: 7}, (_, offset) => {
    const dateKey = addDays(todayKey, offset);
    const focus = focusForOffset(
      offset,
      dayActivity,
      todayKey,
      recovery && offset <= 1,
      onboardingAssessment,
    );
    const groups = groupsForFocus(focus, offset);
    const count = focus === 'strength' ? 3 : focus === 'recovery' ? 2 : 2;
    const selected = pickExercises(safeExercises, groups, avoidGroups, count);
    const safeSelected =
      selected.length > 0
        ? selected
        : safeExercises.slice(0, count).filter(Boolean);
    const durationSeconds = durationForFocus(
      focus,
      streak,
      stopCount,
      onboardingAssessment,
      crushedGoal,
    );

    return {
      dateKey,
      label:
        crushedGoal && focus === 'strength'
          ? `Progressive ${labelForFocus(focus, offset).toLowerCase()}`
          : labelForFocus(focus, offset),
      startTime: onboardingAssessment?.reminderTime ?? '09:00',
      endTime: focus === 'strength' ? '18:00' : '17:00',
      reminderIntervalMinutes: focus === 'strength' ? 180 : 120,
      enabled: true,
      exercises: safeSelected.map((exercise, order) => ({
        exerciseId: exercise.id,
        durationSeconds,
        order,
      })),
    };
  });
}
