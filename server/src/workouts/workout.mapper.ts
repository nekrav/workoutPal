import { toExerciseDto } from '../exercises/exercise.mapper';
import { Workout, WorkoutExercise, WorkoutScheduleItem } from '../entities';
import {
  ScheduledWorkoutDto,
  WorkoutDto,
  WorkoutExerciseDto,
} from './dto/workout.dto';

function toScheduleDto(item: WorkoutScheduleItem): ScheduledWorkoutDto {
  return {
    id: item.id,
    workoutId: item.workoutId,
    scheduledDate: item.scheduledDate,
    scheduledTime: item.scheduledTime,
  };
}

function toWorkoutExerciseDto(item: WorkoutExercise): WorkoutExerciseDto {
  const dto: WorkoutExerciseDto = {
    exercise: toExerciseDto(item.exercise),
    order: item.order,
  };
  if (item.sets != null) dto.sets = item.sets;
  if (item.reps != null) dto.reps = item.reps;
  if (item.restSeconds != null) dto.restSeconds = item.restSeconds;
  return dto;
}

/**
 * Maps a fully-loaded Workout entity (with `exercises` and `schedule`) to the
 * mobile-compatible `Workout` JSON shape. Exercises are ordered by their slot
 * order; the schedule is sorted by date then time; and the redundant
 * `scheduledDates` / `scheduledTimes` arrays are derived from it, exactly as
 * the app's `getWorkouts` produces them.
 */
export function toWorkoutDto(workout: Workout): WorkoutDto {
  const exercises = [...(workout.exercises ?? [])]
    .sort((a, b) => a.order - b.order)
    .map(toWorkoutExerciseDto);

  const schedule = [...(workout.schedule ?? [])]
    .sort((a, b) =>
      a.scheduledDate === b.scheduledDate
        ? a.scheduledTime.localeCompare(b.scheduledTime)
        : a.scheduledDate.localeCompare(b.scheduledDate),
    )
    .map(toScheduleDto);

  return {
    id: workout.id,
    name: workout.name,
    description: workout.description ?? '',
    durationMinutes: workout.durationMinutes ?? 0,
    exercises,
    scheduledDates: schedule.map((item) => item.scheduledDate),
    scheduledTimes: schedule.map((item) => item.scheduledTime),
    schedule,
    createdAt: workout.createdAt.toISOString(),
    updatedAt: workout.updatedAt.toISOString(),
  };
}
