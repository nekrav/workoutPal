import { PartialType } from '@nestjs/swagger';

import { CreateExerciseDto } from './create-exercise.dto';

/** Update payload — every field of `CreateExerciseDto` made optional. */
export class UpdateExerciseDto extends PartialType(CreateExerciseDto) {}
