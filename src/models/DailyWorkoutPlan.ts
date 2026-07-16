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

export type MuscleActivityCounts = Record<
  import('./Exercise').MuscleGroup,
  number
>;
