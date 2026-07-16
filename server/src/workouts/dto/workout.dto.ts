import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ExerciseDto } from '../../exercises/dto/exercise.dto';

/** Mirrors the mobile `ScheduledWorkout` model. */
export class ScheduledWorkoutDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  workoutId!: string;

  @ApiProperty({ example: '2026-07-09' })
  scheduledDate!: string;

  @ApiProperty({ example: '08:00' })
  scheduledTime!: string;
}

/** Mirrors the mobile `WorkoutExercise` model. */
export class WorkoutExerciseDto {
  @ApiProperty({ type: ExerciseDto })
  exercise!: ExerciseDto;

  @ApiProperty()
  order!: number;

  @ApiPropertyOptional()
  sets?: number;

  @ApiPropertyOptional()
  reps?: number;

  @ApiPropertyOptional()
  restSeconds?: number;
}

/** Mirrors the mobile `Workout` model, including the redundant
 * `scheduledDates` / `scheduledTimes` convenience arrays the app expects. */
export class WorkoutDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty()
  durationMinutes!: number;

  @ApiProperty({ type: [WorkoutExerciseDto] })
  exercises!: WorkoutExerciseDto[];

  @ApiProperty({ type: [String] })
  scheduledDates!: string[];

  @ApiProperty({ type: [String] })
  scheduledTimes!: string[];

  @ApiProperty({ type: [ScheduledWorkoutDto] })
  schedule!: ScheduledWorkoutDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
