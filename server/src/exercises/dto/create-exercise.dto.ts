import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayMaxSize,
  MaxLength,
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
  @ApiPropertyOptional({ enum: ['beginner', 'intermediate', 'advanced'] })
  @IsOptional()
  @IsIn(['beginner', 'intermediate', 'advanced'])
  difficultyLevel?: 'beginner' | 'intermediate' | 'advanced';
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  regressionId?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  progressionId?: string;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @MaxLength(1000, { each: true })
  contraindications?: string[];
}
