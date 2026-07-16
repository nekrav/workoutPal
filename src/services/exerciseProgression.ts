import type {Exercise, ExerciseDifficultyLevel} from '../models';

export type ProgressionMetadata = {
  difficultyLevel: ExerciseDifficultyLevel;
  regressionId?: string;
  progressionId?: string;
  contraindications: string[];
  coachingTips: string[];
};

const baseMeta: ProgressionMetadata = {
  difficultyLevel: 'beginner',
  contraindications: [],
  coachingTips: ['Move with control.', 'Stop if you feel sharp pain.'],
};

const progressionById: Record<string, ProgressionMetadata> = {
  exercise_bodyweight_incline_push_up: {
    difficultyLevel: 'beginner',
    progressionId: 'exercise_bodyweight_push_up',
    contraindications: ['wrist pain', 'shoulder pain'],
    coachingTips: [
      'Keep ribs tucked.',
      'Lower chest to the surface with control.',
    ],
  },
  exercise_bodyweight_push_up: {
    difficultyLevel: 'intermediate',
    regressionId: 'exercise_bodyweight_incline_push_up',
    progressionId: 'exercise_bodyweight_decline_push_up',
    contraindications: ['wrist pain', 'shoulder pain'],
    coachingTips: [
      'Brace your core.',
      'Elbows track about 45 degrees from ribs.',
    ],
  },
  exercise_bodyweight_decline_push_up: {
    difficultyLevel: 'advanced',
    regressionId: 'exercise_bodyweight_push_up',
    progressionId: 'exercise_bodyweight_diamond_push_up',
    contraindications: ['wrist pain', 'shoulder pain'],
    coachingTips: [
      'Keep hips level.',
      'Own regular push-ups before elevating feet.',
    ],
  },
  exercise_bodyweight_diamond_push_up: {
    difficultyLevel: 'advanced',
    regressionId: 'exercise_bodyweight_push_up',
    contraindications: ['wrist pain', 'elbow pain'],
    coachingTips: [
      'Keep shoulders away from ears.',
      'Use a slower tempo before adding reps.',
    ],
  },
  exercise_bodyweight_bodyweight_squat: {
    difficultyLevel: 'beginner',
    progressionId: 'exercise_bodyweight_split_squat',
    contraindications: ['sharp knee pain', 'sharp hip pain'],
    coachingTips: [
      'Sit hips back.',
      'Knees track over toes.',
      'Keep heels heavy.',
    ],
  },
  exercise_bodyweight_split_squat: {
    difficultyLevel: 'intermediate',
    regressionId: 'exercise_bodyweight_bodyweight_squat',
    progressionId: 'exercise_bodyweight_bulgarian_split_squat',
    contraindications: ['sharp knee pain', 'balance limitation'],
    coachingTips: [
      'Stay tall.',
      'Drop straight down instead of drifting forward.',
    ],
  },
  exercise_bodyweight_bulgarian_split_squat: {
    difficultyLevel: 'advanced',
    regressionId: 'exercise_bodyweight_split_squat',
    progressionId: 'exercise_bodyweight_jump_squat',
    contraindications: ['sharp knee pain', 'balance limitation'],
    coachingTips: [
      'Start shallow.',
      'Use a chair or wall for balance if needed.',
    ],
  },
  exercise_bodyweight_jump_squat: {
    difficultyLevel: 'advanced',
    regressionId: 'exercise_bodyweight_bodyweight_squat',
    contraindications: ['knee pain', 'ankle pain', 'downstairs neighbor'],
    coachingTips: [
      'Land softly.',
      'Use bodyweight squats if joints feel cranky.',
    ],
  },
  exercise_bodyweight_glute_bridge: {
    difficultyLevel: 'beginner',
    progressionId: 'exercise_bodyweight_single_leg_glute_bridge',
    contraindications: ['sharp lower-back pain'],
    coachingTips: [
      'Squeeze glutes at the top.',
      'Do not arch through the low back.',
    ],
  },
  exercise_bodyweight_dead_bug: {
    difficultyLevel: 'beginner',
    progressionId: 'exercise_bodyweight_plank',
    contraindications: ['sharp lower-back pain'],
    coachingTips: [
      'Press low back gently toward the floor.',
      'Move opposite arm and leg slowly.',
    ],
  },
  exercise_bodyweight_bird_dog: {
    difficultyLevel: 'beginner',
    progressionId: 'exercise_bodyweight_plank',
    contraindications: ['wrist pain', 'sharp lower-back pain'],
    coachingTips: ['Keep hips square.', 'Reach long, not high.'],
  },
  exercise_bodyweight_plank: {
    difficultyLevel: 'intermediate',
    regressionId: 'exercise_bodyweight_dead_bug',
    progressionId: 'exercise_bodyweight_side_plank',
    contraindications: ['shoulder pain', 'sharp lower-back pain'],
    coachingTips: ['Squeeze glutes.', 'Push the floor away.'],
  },
  exercise_bodyweight_side_plank: {
    difficultyLevel: 'intermediate',
    regressionId: 'exercise_bodyweight_plank',
    progressionId: 'exercise_bodyweight_plank_jack',
    contraindications: ['shoulder pain'],
    coachingTips: ['Stack ribs over hips.', 'Start from knees if needed.'],
  },
  exercise_bodyweight_plank_jack: {
    difficultyLevel: 'advanced',
    regressionId: 'exercise_bodyweight_plank',
    contraindications: ['wrist pain', 'shoulder pain', 'knee pain'],
    coachingTips: [
      'Keep hips quiet.',
      'Step one foot at a time for low impact.',
    ],
  },
};

function inferByName(exercise: Exercise): ProgressionMetadata {
  const name = exercise.name.toLowerCase();
  if (
    name.includes('jump') ||
    name.includes('pistol') ||
    name.includes('archer') ||
    name.includes('planche') ||
    name.includes('bulgarian')
  ) {
    return {
      ...baseMeta,
      difficultyLevel: 'advanced',
      contraindications: ['joint pain', 'poor landing control'],
    };
  }
  if (
    name.includes('push-up') ||
    name.includes('plank') ||
    name.includes('lunge') ||
    name.includes('split')
  ) {
    return {...baseMeta, difficultyLevel: 'intermediate'};
  }
  return baseMeta;
}

export function progressionForExercise(
  exercise: Exercise,
): ProgressionMetadata {
  return progressionById[exercise.id] ?? inferByName(exercise);
}

export function enrichExerciseProgression(exercise: Exercise): Exercise {
  const metadata = progressionForExercise(exercise);
  return {
    ...exercise,
    difficultyLevel: exercise.difficultyLevel ?? metadata.difficultyLevel,
    regressionId: exercise.regressionId ?? metadata.regressionId,
    progressionId: exercise.progressionId ?? metadata.progressionId,
    contraindications:
      exercise.contraindications && exercise.contraindications.length > 0
        ? exercise.contraindications
        : metadata.contraindications,
  };
}

export function levelLabel(level: ExerciseDifficultyLevel): string {
  switch (level) {
    case 'beginner':
      return 'Beginner';
    case 'intermediate':
      return 'Intermediate';
    case 'advanced':
      return 'Advanced';
  }
}

export function nextProgressionLabel(
  exercise: Exercise,
  allExercises: Exercise[],
): string | null {
  if (!exercise.progressionId) {
    return null;
  }
  return (
    allExercises.find(item => item.id === exercise.progressionId)?.name ?? null
  );
}

export function regressionLabel(
  exercise: Exercise,
  allExercises: Exercise[],
): string | null {
  if (!exercise.regressionId) {
    return null;
  }
  return (
    allExercises.find(item => item.id === exercise.regressionId)?.name ?? null
  );
}
