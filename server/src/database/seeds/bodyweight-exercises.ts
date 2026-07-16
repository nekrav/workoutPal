/* eslint-disable */
// AUTO-COPIED from the mobile app (src/data/bodyweightExercises.ts) so the API
// seeds the identical exercise library. Keep in sync if the app catalog changes.

import type { MuscleGroup } from '../../common/domain/types';

/** A library exercise with a stable, canonical id (owner is null = global). */
export interface SeedExercise {
  id: string;
  name: string;
  description: string;
  steps: string[];
  durationMinutes: number;
  muscleGroups: MuscleGroup[];
  equipment?: string[];
  notes?: string;
}
export const BODYWEIGHT_EXERCISE_SOURCES = [
  'https://www.self.com/gallery/bodyweight-exercises-you-can-do-at-home',
  'https://darebee.com/exercises.html',
];

export const bodyweightExercises: SeedExercise[] = [
  {
    id: 'exercise_bodyweight_push_up',
    name: 'Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_incline_push_up',
    name: 'Incline Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the incline push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_decline_push_up',
    name: 'Decline Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the decline push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_wide_push_up',
    name: 'Wide Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the wide push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_diamond_push_up',
    name: 'Diamond Push-Up',
    description:
      'A popular bodyweight movement for training triceps, chest, shoulders without gym equipment.',
    steps: [
      'Set up with control for the diamond push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'triceps',
      'chest',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_pike_push_up',
    name: 'Pike Push-Up',
    description:
      'A popular bodyweight movement for training shoulders, triceps, core without gym equipment.',
    steps: [
      'Set up with control for the pike push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'shoulders',
      'triceps',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_archer_push_up',
    name: 'Archer Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the archer push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_pseudo_planche_push_up',
    name: 'Pseudo Planche Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the pseudo planche push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_spiderman_push_up',
    name: 'Spiderman Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the spiderman push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
      'core',
      'hip_flexors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_hand_release_push_up',
    name: 'Hand-Release Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the hand-release push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bodyweight_squat',
    name: 'Bodyweight Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the bodyweight squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_jump_squat',
    name: 'Jump Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the jump squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'calves',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_pulse_squat',
    name: 'Pulse Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the pulse squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_sumo_squat',
    name: 'Sumo Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, adductors without gym equipment.',
    steps: [
      'Set up with control for the sumo squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'adductors',
      'hamstrings',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_split_squat',
    name: 'Split Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the split squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bulgarian_split_squat',
    name: 'Bulgarian Split Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the bulgarian split squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_reverse_lunge',
    name: 'Reverse Lunge',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the reverse lunge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_forward_lunge',
    name: 'Forward Lunge',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the forward lunge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_walking_lunge',
    name: 'Walking Lunge',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the walking lunge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_side_lunge',
    name: 'Side Lunge',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, adductors without gym equipment.',
    steps: [
      'Set up with control for the side lunge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'adductors',
      'abductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_curtsy_lunge',
    name: 'Curtsy Lunge',
    description:
      'A popular bodyweight movement for training glutes, quadriceps, abductors without gym equipment.',
    steps: [
      'Set up with control for the curtsy lunge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'glutes',
      'quadriceps',
      'abductors',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_cossack_squat',
    name: 'Cossack Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, adductors without gym equipment.',
    steps: [
      'Set up with control for the cossack squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'adductors',
      'hamstrings',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_pistol_squat',
    name: 'Pistol Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the pistol squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_shrimp_squat',
    name: 'Shrimp Squat',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the shrimp squat.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_step_up',
    name: 'Step-Up',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the step-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'calves',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_single_leg_romanian_deadlift',
    name: 'Single-Leg Romanian Deadlift',
    description:
      'A popular bodyweight movement for training hamstrings, glutes, core without gym equipment.',
    steps: [
      'Set up with control for the single-leg romanian deadlift.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'hamstrings',
      'glutes',
      'core',
      'calves',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_wall_sit',
    name: 'Wall Sit',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, core without gym equipment.',
    steps: [
      'Set up with control for the wall sit.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_glute_bridge',
    name: 'Glute Bridge',
    description:
      'A popular bodyweight movement for training glutes, hamstrings, core without gym equipment.',
    steps: [
      'Set up with control for the glute bridge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_single_leg_glute_bridge',
    name: 'Single-Leg Glute Bridge',
    description:
      'A popular bodyweight movement for training glutes, hamstrings, core without gym equipment.',
    steps: [
      'Set up with control for the single-leg glute bridge.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_hip_thrust',
    name: 'Hip Thrust',
    description:
      'A popular bodyweight movement for training glutes, hamstrings, core without gym equipment.',
    steps: [
      'Set up with control for the hip thrust.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_frog_pump',
    name: 'Frog Pump',
    description:
      'A popular bodyweight movement for training glutes, adductors without gym equipment.',
    steps: [
      'Set up with control for the frog pump.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['glutes', 'adductors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_donkey_kick',
    name: 'Donkey Kick',
    description:
      'A popular bodyweight movement for training glutes, hamstrings, core without gym equipment.',
    steps: [
      'Set up with control for the donkey kick.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'glutes',
      'hamstrings',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_fire_hydrant',
    name: 'Fire Hydrant',
    description:
      'A popular bodyweight movement for training glutes, abductors, core without gym equipment.',
    steps: [
      'Set up with control for the fire hydrant.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'glutes',
      'abductors',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_side_lying_leg_raise',
    name: 'Side-Lying Leg Raise',
    description:
      'A popular bodyweight movement for training abductors, glutes, core without gym equipment.',
    steps: [
      'Set up with control for the side-lying leg raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'abductors',
      'glutes',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_calf_raise',
    name: 'Calf Raise',
    description:
      'A popular bodyweight movement for training calves without gym equipment.',
    steps: [
      'Set up with control for the calf raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['calves'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_single_leg_calf_raise',
    name: 'Single-Leg Calf Raise',
    description:
      'A popular bodyweight movement for training calves, core without gym equipment.',
    steps: [
      'Set up with control for the single-leg calf raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['calves', 'core'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bear_crawl',
    name: 'Bear Crawl',
    description:
      'A popular bodyweight movement for training full body, shoulders, core without gym equipment.',
    steps: [
      'Set up with control for the bear crawl.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'full_body',
      'shoulders',
      'core',
      'quadriceps',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_crab_walk',
    name: 'Crab Walk',
    description:
      'A popular bodyweight movement for training full body, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the crab walk.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'full_body',
      'shoulders',
      'triceps',
      'glutes',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_inchworm',
    name: 'Inchworm',
    description:
      'A popular bodyweight movement for training full body, shoulders, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the inchworm.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'full_body',
      'shoulders',
      'hamstrings',
      'core',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_duck_walk',
    name: 'Duck Walk',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the duck walk.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_plank',
    name: 'Plank',
    description:
      'A popular bodyweight movement for training core, shoulders, glutes without gym equipment.',
    steps: [
      'Set up with control for the plank.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'glutes',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_forearm_plank',
    name: 'Forearm Plank',
    description:
      'A popular bodyweight movement for training core, shoulders, glutes without gym equipment.',
    steps: [
      'Set up with control for the forearm plank.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'glutes',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_side_plank',
    name: 'Side Plank',
    description:
      'A popular bodyweight movement for training core, shoulders, abductors without gym equipment.',
    steps: [
      'Set up with control for the side plank.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'abductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_reverse_plank',
    name: 'Reverse Plank',
    description:
      'A popular bodyweight movement for training core, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the reverse plank.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'glutes',
      'hamstrings',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_plank_shoulder_tap',
    name: 'Plank Shoulder Tap',
    description:
      'A popular bodyweight movement for training core, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the plank shoulder tap.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'triceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_plank_jack',
    name: 'Plank Jack',
    description:
      'A popular bodyweight movement for training core, shoulders, cardio without gym equipment.',
    steps: [
      'Set up with control for the plank jack.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'core',
      'shoulders',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_mountain_climber',
    name: 'Mountain Climber',
    description:
      'A popular bodyweight movement for training core, hip flexors, shoulders without gym equipment.',
    steps: [
      'Set up with control for the mountain climber.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'core',
      'hip_flexors',
      'shoulders',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_cross_body_mountain_climber',
    name: 'Cross-Body Mountain Climber',
    description:
      'A popular bodyweight movement for training core, hip flexors, shoulders without gym equipment.',
    steps: [
      'Set up with control for the cross-body mountain climber.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'core',
      'hip_flexors',
      'shoulders',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_dead_bug',
    name: 'Dead Bug',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the dead bug.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bird_dog',
    name: 'Bird Dog',
    description:
      'A popular bodyweight movement for training core, glutes, back without gym equipment.',
    steps: [
      'Set up with control for the bird dog.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'glutes',
      'back',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_hollow_body_hold',
    name: 'Hollow Body Hold',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the hollow body hold.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_hollow_rock',
    name: 'Hollow Rock',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the hollow rock.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_v_up',
    name: 'V-Up',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the v-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_sit_up',
    name: 'Sit-Up',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the sit-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_crunch',
    name: 'Crunch',
    description:
      'A popular bodyweight movement for training core without gym equipment.',
    steps: [
      'Set up with control for the crunch.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bicycle_crunch',
    name: 'Bicycle Crunch',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the bicycle crunch.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_reverse_crunch',
    name: 'Reverse Crunch',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the reverse crunch.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_leg_raise',
    name: 'Leg Raise',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the leg raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_flutter_kick',
    name: 'Flutter Kick',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the flutter kick.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_scissor_kick',
    name: 'Scissor Kick',
    description:
      'A popular bodyweight movement for training core, hip flexors, adductors without gym equipment.',
    steps: [
      'Set up with control for the scissor kick.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'hip_flexors',
      'adductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_russian_twist',
    name: 'Russian Twist',
    description:
      'A popular bodyweight movement for training core without gym equipment.',
    steps: [
      'Set up with control for the russian twist.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_heel_touch',
    name: 'Heel Touch',
    description:
      'A popular bodyweight movement for training core without gym equipment.',
    steps: [
      'Set up with control for the heel touch.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_toe_touch_crunch',
    name: 'Toe Touch Crunch',
    description:
      'A popular bodyweight movement for training core, hip flexors without gym equipment.',
    steps: [
      'Set up with control for the toe touch crunch.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['core', 'hip_flexors'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_superman',
    name: 'Superman',
    description:
      'A popular bodyweight movement for training back, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the superman.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'back',
      'glutes',
      'hamstrings',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_superman_pull',
    name: 'Superman Pull',
    description:
      'A popular bodyweight movement for training back, shoulders, glutes without gym equipment.',
    steps: [
      'Set up with control for the superman pull.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'back',
      'shoulders',
      'glutes',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_prone_y_raise',
    name: 'Prone Y Raise',
    description:
      'A popular bodyweight movement for training back, shoulders without gym equipment.',
    steps: [
      'Set up with control for the prone y raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['back', 'shoulders'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_prone_t_raise',
    name: 'Prone T Raise',
    description:
      'A popular bodyweight movement for training back, shoulders without gym equipment.',
    steps: [
      'Set up with control for the prone t raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['back', 'shoulders'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_prone_w_raise',
    name: 'Prone W Raise',
    description:
      'A popular bodyweight movement for training back, shoulders without gym equipment.',
    steps: [
      'Set up with control for the prone w raise.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: ['back', 'shoulders'],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_reverse_snow_angel',
    name: 'Reverse Snow Angel',
    description:
      'A popular bodyweight movement for training back, shoulders, glutes without gym equipment.',
    steps: [
      'Set up with control for the reverse snow angel.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'back',
      'shoulders',
      'glutes',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_swimmer',
    name: 'Swimmer',
    description:
      'A popular bodyweight movement for training back, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the swimmer.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'back',
      'glutes',
      'hamstrings',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_burpee',
    name: 'Burpee',
    description:
      'A popular bodyweight movement for training full body, cardio, chest without gym equipment.',
    steps: [
      'Set up with control for the burpee.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'full_body',
      'cardio',
      'chest',
      'shoulders',
      'quadriceps',
      'glutes',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_half_burpee',
    name: 'Half Burpee',
    description:
      'A popular bodyweight movement for training full body, cardio, core without gym equipment.',
    steps: [
      'Set up with control for the half burpee.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'full_body',
      'cardio',
      'core',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_squat_thrust',
    name: 'Squat Thrust',
    description:
      'A popular bodyweight movement for training full body, cardio, core without gym equipment.',
    steps: [
      'Set up with control for the squat thrust.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'full_body',
      'cardio',
      'core',
      'quadriceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_high_knees',
    name: 'High Knees',
    description:
      'A popular bodyweight movement for training cardio, hip flexors, calves without gym equipment.',
    steps: [
      'Set up with control for the high knees.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'hip_flexors',
      'calves',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_butt_kicks',
    name: 'Butt Kicks',
    description:
      'A popular bodyweight movement for training cardio, hamstrings, calves without gym equipment.',
    steps: [
      'Set up with control for the butt kicks.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'hamstrings',
      'calves',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_jumping_jack',
    name: 'Jumping Jack',
    description:
      'A popular bodyweight movement for training cardio, calves, shoulders without gym equipment.',
    steps: [
      'Set up with control for the jumping jack.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'calves',
      'shoulders',
      'adductors',
      'abductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_star_jump',
    name: 'Star Jump',
    description:
      'A popular bodyweight movement for training cardio, full body, shoulders without gym equipment.',
    steps: [
      'Set up with control for the star jump.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'full_body',
      'shoulders',
      'calves',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_skater_hop',
    name: 'Skater Hop',
    description:
      'A popular bodyweight movement for training cardio, glutes, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the skater hop.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'glutes',
      'quadriceps',
      'abductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_lateral_shuffle',
    name: 'Lateral Shuffle',
    description:
      'A popular bodyweight movement for training cardio, glutes, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the lateral shuffle.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'glutes',
      'quadriceps',
      'abductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_fast_feet',
    name: 'Fast Feet',
    description:
      'A popular bodyweight movement for training cardio, calves, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the fast feet.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'calves',
      'quadriceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_tuck_jump',
    name: 'Tuck Jump',
    description:
      'A popular bodyweight movement for training cardio, quadriceps, glutes without gym equipment.',
    steps: [
      'Set up with control for the tuck jump.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'quadriceps',
      'glutes',
      'core',
      'calves',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_broad_jump',
    name: 'Broad Jump',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the broad jump.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'calves',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_frog_jump',
    name: 'Frog Jump',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the frog jump.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_lunge_jump',
    name: 'Lunge Jump',
    description:
      'A popular bodyweight movement for training quadriceps, glutes, hamstrings without gym equipment.',
    steps: [
      'Set up with control for the lunge jump.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'quadriceps',
      'glutes',
      'hamstrings',
      'calves',
      'cardio',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_seal_jack',
    name: 'Seal Jack',
    description:
      'A popular bodyweight movement for training cardio, chest, shoulders without gym equipment.',
    steps: [
      'Set up with control for the seal jack.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'chest',
      'shoulders',
      'adductors',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_power_skip',
    name: 'Power Skip',
    description:
      'A popular bodyweight movement for training cardio, quadriceps, glutes without gym equipment.',
    steps: [
      'Set up with control for the power skip.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'quadriceps',
      'glutes',
      'calves',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_a_skip',
    name: 'A-Skip',
    description:
      'A popular bodyweight movement for training cardio, hip flexors, calves without gym equipment.',
    steps: [
      'Set up with control for the a-skip.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'hip_flexors',
      'calves',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_carioca',
    name: 'Carioca',
    description:
      'A popular bodyweight movement for training cardio, abductors, adductors without gym equipment.',
    steps: [
      'Set up with control for the carioca.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'abductors',
      'adductors',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_shadow_boxing',
    name: 'Shadow Boxing',
    description:
      'A popular bodyweight movement for training cardio, shoulders, core without gym equipment.',
    steps: [
      'Set up with control for the shadow boxing.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'shoulders',
      'core',
      'chest',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_speed_skater_touch',
    name: 'Speed Skater Touch',
    description:
      'A popular bodyweight movement for training cardio, glutes, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the speed skater touch.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 5,
    muscleGroups: [
      'cardio',
      'glutes',
      'quadriceps',
      'core',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_triceps_dip',
    name: 'Triceps Dip',
    description:
      'A popular bodyweight movement for training triceps, chest, shoulders without gym equipment.',
    steps: [
      'Set up with control for the triceps dip.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'triceps',
      'chest',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bench_dip',
    name: 'Bench Dip',
    description:
      'A popular bodyweight movement for training triceps, chest, shoulders without gym equipment.',
    steps: [
      'Set up with control for the bench dip.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'triceps',
      'chest',
      'shoulders',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_down_dog_push_up',
    name: 'Down Dog Push-Up',
    description:
      'A popular bodyweight movement for training shoulders, triceps, chest without gym equipment.',
    steps: [
      'Set up with control for the down dog push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'shoulders',
      'triceps',
      'chest',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_dive_bomber_push_up',
    name: 'Dive Bomber Push-Up',
    description:
      'A popular bodyweight movement for training chest, shoulders, triceps without gym equipment.',
    steps: [
      'Set up with control for the dive bomber push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'shoulders',
      'triceps',
      'core',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_cobra_push_up',
    name: 'Cobra Push-Up',
    description:
      'A popular bodyweight movement for training chest, triceps, back without gym equipment.',
    steps: [
      'Set up with control for the cobra push-up.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'chest',
      'triceps',
      'back',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_wall_walk',
    name: 'Wall Walk',
    description:
      'A popular bodyweight movement for training shoulders, triceps, core without gym equipment.',
    steps: [
      'Set up with control for the wall walk.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'shoulders',
      'triceps',
      'core',
      'full_body',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bear_plank',
    name: 'Bear Plank',
    description:
      'A popular bodyweight movement for training core, shoulders, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the bear plank.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'quadriceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_bear_plank_shoulder_tap',
    name: 'Bear Plank Shoulder Tap',
    description:
      'A popular bodyweight movement for training core, shoulders, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the bear plank shoulder tap.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'quadriceps',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_tabletop_reach',
    name: 'Tabletop Reach',
    description:
      'A popular bodyweight movement for training core, glutes, shoulders without gym equipment.',
    steps: [
      'Set up with control for the tabletop reach.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'glutes',
      'shoulders',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
  {
    id: 'exercise_bodyweight_beast_reach',
    name: 'Beast Reach',
    description:
      'A popular bodyweight movement for training core, shoulders, quadriceps without gym equipment.',
    steps: [
      'Set up with control for the beast reach.',
      'Move through a comfortable, full range of motion while keeping your core engaged.',
      'Return to the start position and repeat with steady breathing.',
    ],
    durationMinutes: 6,
    muscleGroups: [
      'core',
      'shoulders',
      'quadriceps',
      'mobility',
    ],
    equipment: ['bodyweight'],
  },
];
