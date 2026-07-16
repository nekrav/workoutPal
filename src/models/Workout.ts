import type {Exercise} from './Exercise';

export type ScheduledWorkout = {
  id: string;
  workoutId: string;
  scheduledDate: string;
  scheduledTime: string;
};

export type WorkoutExercise = {
  exercise: Exercise;
  order: number;
  sets?: number;
  reps?: number;
  restSeconds?: number;
};

export type Workout = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  exercises: WorkoutExercise[];
  scheduledDates: string[];
  scheduledTimes: string[];
  schedule: ScheduledWorkout[];
  createdAt: string;
  updatedAt: string;
};

export type NewWorkout = {
  name: string;
  description: string;
  durationMinutes: number;
  exercises: Array<{
    exerciseId: string;
    order: number;
    sets?: number;
    reps?: number;
    restSeconds?: number;
  }>;
  schedule: Array<{
    scheduledDate: string;
    scheduledTime: string;
  }>;
};
