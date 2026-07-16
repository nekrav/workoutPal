import type {
  EquipmentOption,
  FitnessGoal,
  FitnessLevel,
  LimitationOption,
  OnboardingAssessment,
  OnboardingDraft,
  TimeAvailability,
} from '../models/Onboarding';

export const ONBOARDING_ASSESSMENT_KEY = 'onboardingAssessment';

const GOALS: FitnessGoal[] = [
  'lose_weight',
  'build_strength',
  'desk_mobility',
  'reduce_back_pain',
  'general_fitness',
];
const LEVELS: FitnessLevel[] = ['beginner', 'intermediate', 'advanced'];
const TIMES: TimeAvailability[] = [2, 5, 10, 20];
const EQUIPMENT: EquipmentOption[] = [
  'none',
  'dumbbells',
  'bands',
  'pull_up_bar',
];
const LIMITATIONS: LimitationOption[] = [
  'knees',
  'lower_back',
  'shoulders',
  'wrists',
];

export const defaultOnboardingDraft: OnboardingDraft = {
  goal: 'desk_mobility',
  level: 'beginner',
  timeAvailability: 5,
  equipment: ['none'],
  limitations: [],
  workoutDays: [1, 2, 3, 4, 5],
  reminderTime: '09:00',
};

function includes<T extends string | number>(
  values: T[],
  value: unknown,
): value is T {
  return values.includes(value as T);
}

function validTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validWorkoutDays(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return defaultOnboardingDraft.workoutDays;
  }
  const days = value
    .map(item => Number(item))
    .filter(item => Number.isInteger(item) && item >= 0 && item <= 6);
  return days.length > 0 ? Array.from(new Set(days)).sort() : [1, 3, 5];
}

export function completeOnboardingDraft(
  draft: OnboardingDraft,
  now: Date = new Date(),
): OnboardingAssessment {
  const equipment = draft.equipment.includes('none')
    ? ['none' as EquipmentOption]
    : draft.equipment.filter(item => item !== 'none');

  return {
    goal: draft.goal,
    level: draft.level,
    timeAvailability: draft.timeAvailability,
    equipment: equipment.length > 0 ? equipment : ['none'],
    limitations: Array.from(new Set(draft.limitations)),
    workoutDays: validWorkoutDays(draft.workoutDays),
    reminderTime: validTime(draft.reminderTime) ? draft.reminderTime : '09:00',
    completedAt: now.toISOString(),
  };
}

export function serializeOnboardingAssessment(
  assessment: OnboardingAssessment,
): string {
  return JSON.stringify(assessment);
}

export function parseOnboardingAssessment(
  value: string | null | undefined,
): OnboardingAssessment | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as Partial<OnboardingAssessment>;
    if (
      !includes(GOALS, parsed.goal) ||
      !includes(LEVELS, parsed.level) ||
      !includes(TIMES, parsed.timeAvailability) ||
      !validTime(parsed.reminderTime) ||
      typeof parsed.completedAt !== 'string'
    ) {
      return null;
    }

    const rawEquipment = Array.isArray(parsed.equipment)
      ? parsed.equipment.filter(item => includes(EQUIPMENT, item))
      : [];
    const equipment: EquipmentOption[] =
      rawEquipment.length > 0 ? rawEquipment : ['none'];
    const limitations: LimitationOption[] = Array.isArray(parsed.limitations)
      ? parsed.limitations.filter(item => includes(LIMITATIONS, item))
      : [];

    return {
      goal: parsed.goal,
      level: parsed.level,
      timeAvailability: parsed.timeAvailability,
      equipment: equipment.length > 0 ? equipment : ['none'],
      limitations,
      workoutDays: validWorkoutDays(parsed.workoutDays),
      reminderTime: parsed.reminderTime,
      completedAt: parsed.completedAt,
    };
  } catch {
    return null;
  }
}

export function goalLabel(goal: FitnessGoal): string {
  switch (goal) {
    case 'lose_weight':
      return 'Lose weight';
    case 'build_strength':
      return 'Build strength';
    case 'desk_mobility':
      return 'Desk mobility';
    case 'reduce_back_pain':
      return 'Reduce back pain';
    case 'general_fitness':
      return 'General fitness';
  }
}

export function levelLabel(level: FitnessLevel): string {
  switch (level) {
    case 'beginner':
      return 'Beginner';
    case 'intermediate':
      return 'Intermediate';
    case 'advanced':
      return 'Advanced';
  }
}

export function equipmentLabel(equipment: EquipmentOption): string {
  switch (equipment) {
    case 'none':
      return 'No equipment';
    case 'dumbbells':
      return 'Dumbbells';
    case 'bands':
      return 'Bands';
    case 'pull_up_bar':
      return 'Pull-up bar';
  }
}

export function limitationLabel(limitation: LimitationOption): string {
  switch (limitation) {
    case 'knees':
      return 'Knees';
    case 'lower_back':
      return 'Lower back';
    case 'shoulders':
      return 'Shoulders';
    case 'wrists':
      return 'Wrists';
  }
}

export function assessmentSummary(assessment: OnboardingAssessment): string {
  const equipment = assessment.equipment.map(equipmentLabel).join(', ');
  const limitations = assessment.limitations.length
    ? assessment.limitations.map(limitationLabel).join(', ')
    : 'No limits';
  return `${goalLabel(assessment.goal)} · ${levelLabel(assessment.level)} · ${
    assessment.timeAvailability
  } min · ${equipment} · ${limitations}`;
}
