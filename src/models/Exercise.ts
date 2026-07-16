export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'glutes'
  | 'quadriceps'
  | 'hamstrings'
  | 'calves'
  | 'hip_flexors'
  | 'adductors'
  | 'abductors'
  | 'forearms'
  | 'mobility'
  | 'cardio'
  | 'full_body';

export type ExerciseDifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type Exercise = {
  id: string;
  name: string;
  description: string;
  steps: string[];
  durationMinutes: number;
  muscleGroups: MuscleGroup[];
  equipment?: string[];
  notes?: string | null;
  difficultyLevel?: ExerciseDifficultyLevel;
  regressionId?: string;
  progressionId?: string;
  contraindications?: string[];
  createdAt: string;
  updatedAt: string;
};

export type ExerciseMastery = {
  exerciseId: string;
  completedCount: number;
  cleanStreak: number;
  bestSeconds: number;
  progressionReady: boolean;
  lastCompletedAt: string | null;
};

export type NewExercise = Omit<Exercise, 'id' | 'createdAt' | 'updatedAt'>;
