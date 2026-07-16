import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

import { MUSCLE_GROUPS, MuscleGroup } from '../../common/domain/types';

/** Create payload — mirrors the mobile `NewExercise` type. */
export class CreateExerciseDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  steps!: string[];

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  durationMinutes!: number;

  @ApiProperty({ enum: MUSCLE_GROUPS, isArray: true })
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(MUSCLE_GROUPS, { each: true })
  muscleGroups!: MuscleGroup[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  equipment?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
