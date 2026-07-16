export type FitnessGoal =
  | 'lose_weight'
  | 'build_strength'
  | 'desk_mobility'
  | 'reduce_back_pain'
  | 'general_fitness';

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';

export type TimeAvailability = 2 | 5 | 10 | 20;

export type EquipmentOption = 'none' | 'dumbbells' | 'bands' | 'pull_up_bar';

export type LimitationOption = 'knees' | 'lower_back' | 'shoulders' | 'wrists';

export type OnboardingAssessment = {
  goal: FitnessGoal;
  level: FitnessLevel;
  timeAvailability: TimeAvailability;
  equipment: EquipmentOption[];
  limitations: LimitationOption[];
  workoutDays: number[];
  reminderTime: string;
  completedAt: string;
};

export type OnboardingDraft = Omit<OnboardingAssessment, 'completedAt'>;
