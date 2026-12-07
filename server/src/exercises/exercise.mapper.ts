import { Exercise } from '../entities';
import { ExerciseDto } from './dto/exercise.dto';

/**
 * Maps an Exercise entity to the mobile-compatible `Exercise` JSON shape:
 * timestamps as ISO strings, `equipment` always an array, and `notes` present
 * only when set (matching the app's `rowToExercise`).
 */
export function toExerciseDto(exercise: Exercise): ExerciseDto {
  const dto: ExerciseDto = {
    id: exercise.id,
    name: exercise.name,
    description: exercise.description ?? '',
    steps: exercise.steps ?? [],
    durationMinutes: exercise.durationMinutes ?? 0,
    muscleGroups: exercise.muscleGroups ?? [],
    equipment: exercise.equipment ?? [],
    createdAt: exercise.createdAt.toISOString(),
    updatedAt: exercise.updatedAt.toISOString(),
  };

  if (exercise.notes != null) {
    dto.notes = exercise.notes;
  }

  if (exercise.difficultyLevel != null)
    dto.difficultyLevel = exercise.difficultyLevel;
  if (exercise.regressionId != null) dto.regressionId = exercise.regressionId;
  if (exercise.progressionId != null)
    dto.progressionId = exercise.progressionId;
  if (exercise.contraindications != null)
    dto.contraindications = exercise.contraindications;
  return dto;
}
