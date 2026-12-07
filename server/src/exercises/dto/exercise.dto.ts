import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MuscleGroup } from '../../common/domain/types';

/** Response shape — identical to the mobile `Exercise` model. */
export class ExerciseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ type: [String] })
  steps!: string[];

  @ApiProperty()
  durationMinutes!: number;

  @ApiProperty({ type: [String] })
  muscleGroups!: MuscleGroup[];

  @ApiPropertyOptional({ type: [String] })
  equipment?: string[];

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional({ enum: ['beginner', 'intermediate', 'advanced'] })
  difficultyLevel?: 'beginner' | 'intermediate' | 'advanced';
  @ApiPropertyOptional()
  regressionId?: string;
  @ApiPropertyOptional()
  progressionId?: string;
  @ApiPropertyOptional({ type: [String] })
  contraindications?: string[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
