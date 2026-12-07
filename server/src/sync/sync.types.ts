// Mobile wire types. Runtime validation lives in sync.schema.ts.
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

export type SessionStatus = 'completed' | 'stopped';

export type SessionLog = {
  /** Optional repetitions entered during recovery. Duration is stored separately. */
  quantity?: number | null;
  id: string;
  exerciseId: string;
  exerciseName: string;
  plannedSeconds: number;
  actualSeconds: number;
  xp: number;
  /** Leaderboard points: 10 per minute of exercise. */
  score: number;
  status: SessionStatus;
  startedAt: string;
  completedAt: string;
  /** Local calendar date (YYYY-MM-DD) the session counts toward. */
  logDate: string;
};

export type NewSessionLog = Omit<SessionLog, 'id'>;

export type RecoveryPainLevel = 'none' | 'mild' | 'pain';
export type RecoveryEnergyLevel = 'better' | 'same' | 'tired';

export type RecoveryCheckIn = {
  quantity?: number | null;
  id: string;
  sessionId: string;
  exerciseId: string;
  painLevel: RecoveryPainLevel;
  energyLevel: RecoveryEnergyLevel;
  notes?: string | null;
  createdAt: string;
};

export type NewRecoveryCheckIn = Omit<RecoveryCheckIn, 'id' | 'createdAt'>;

export type DayActivity = {
  logDate: string;
  completedCount: number;
  xp: number;
  score: number;
  activeSeconds: number;
};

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

export type DailyPlanExercise = {
  exerciseId: string;
  durationSeconds: number;
  /** Number of times this exercise should be prompted in the workout window. */
  sets?: number;
  order: number;
};

export type DailyPlanRecurrence = 'once' | 'daily';
export type DailyPlanNotificationSound = 'default' | 'silent';

export type DailyWorkoutPlan = {
  id: string;
  /** Local calendar date in YYYY-MM-DD format. */
  dateKey: string;
  label: string;
  /** Daily reminder window, using local 24-hour HH:MM values. */
  startTime: string;
  endTime: string;
  reminderIntervalMinutes: number;
  /** Missing on legacy plans and treated as a one-day plan. */
  recurrence?: DailyPlanRecurrence;
  /** Missing on legacy plans and treated as the system default sound. */
  notificationSound?: DailyPlanNotificationSound;
  enabled: boolean;
  exercises: DailyPlanExercise[];
  createdAt: string;
  updatedAt: string;
};

export type NewDailyWorkoutPlan = Omit<
  DailyWorkoutPlan,
  'id' | 'createdAt' | 'updatedAt'
>;

/** 0 = Sunday … 6 = Saturday, matching Date.getDay(). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ReminderMode = 'random' | 'ordered' | 'exercise';

export type ReminderPlan = {
  id: string;
  label: string;
  intervalMinutes: number;
  /** Work-window start, 24h "HH:MM". */
  startTime: string;
  /** Work-window end, 24h "HH:MM". */
  endTime: string;
  days: Weekday[];
  mode: ReminderMode;
  /** Set when mode is "exercise"; ignored for "random". */
  exerciseId?: string;
  /** Selected list in delivery order. Absent preserves legacy mode behavior. */
  exerciseIds?: string[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NewReminderPlan = Omit<
  ReminderPlan,
  'id' | 'createdAt' | 'updatedAt'
>;

export type SyncPayload = {
  schemaVersion: 1;
  generatedAt: string;
  account: { id: string; email: string; displayName: string };
  profile: {
    dailyGoal: number;
    onboardingAssessment: OnboardingAssessment | null;
    themeMode?: 'light' | 'dark';
    weeklyMuscleFocus?: { weekStart: string; muscleGroups: MuscleGroup[] }[];
  };
  progress: {
    dayActivity: DayActivity[];
    recentSessions: SessionLog[];
    exerciseMastery?: ExerciseMastery[];
    recoveryCheckIns?: RecoveryCheckIn[];
  };
  plans: DailyWorkoutPlan[];
  reminders?: ReminderPlan[];
  exercises?: Exercise[];
};
