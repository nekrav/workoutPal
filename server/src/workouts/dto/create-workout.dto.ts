import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** One exercise slot in a new workout (mirrors mobile `NewWorkout.exercises[]`). */
export class CreateWorkoutExerciseDto {
  @ApiProperty()
  @IsString()
  exerciseId!: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sets?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  reps?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  restSeconds?: number;
}

/** One scheduled occurrence in a new workout (mirrors mobile `NewWorkout.schedule[]`). */
export class CreateWorkoutScheduleDto {
  @ApiProperty({ example: '2026-07-09' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'scheduledDate must be YYYY-MM-DD.',
  })
  scheduledDate!: string;

  @ApiProperty({ example: '08:00' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduledTime must be HH:MM (24h).',
  })
  scheduledTime!: string;
}

/** Create payload — mirrors the mobile `NewWorkout` type. */
export class CreateWorkoutDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  durationMinutes!: number;

  @ApiProperty({ type: [CreateWorkoutExerciseDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWorkoutExerciseDto)
  exercises!: CreateWorkoutExerciseDto[];

  @ApiProperty({ type: [CreateWorkoutScheduleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWorkoutScheduleDto)
  schedule!: CreateWorkoutScheduleDto[];
}
