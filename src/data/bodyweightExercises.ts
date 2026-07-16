import type {MuscleGroup, NewExercise} from '../models';
export type SeedExercise = NewExercise & {id: string};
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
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
      'triceps' as MuscleGroup,
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
      'hip_flexors' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'calves' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'adductors' as MuscleGroup,
      'hamstrings' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'adductors' as MuscleGroup,
      'abductors' as MuscleGroup,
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
      'glutes' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'abductors' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'adductors' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'calves' as MuscleGroup,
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
      'hamstrings' as MuscleGroup,
      'glutes' as MuscleGroup,
      'core' as MuscleGroup,
      'calves' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'core' as MuscleGroup,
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
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
    muscleGroups: ['glutes' as MuscleGroup, 'adductors' as MuscleGroup],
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
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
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
      'glutes' as MuscleGroup,
      'abductors' as MuscleGroup,
      'core' as MuscleGroup,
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
      'abductors' as MuscleGroup,
      'glutes' as MuscleGroup,
      'core' as MuscleGroup,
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
    muscleGroups: ['calves' as MuscleGroup],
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
    muscleGroups: ['calves' as MuscleGroup, 'core' as MuscleGroup],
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
      'full_body' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'core' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'full_body' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'core' as MuscleGroup,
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
      'full_body' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'core' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'glutes' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'glutes' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'abductors' as MuscleGroup,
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
      'core' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'core' as MuscleGroup,
      'hip_flexors' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'core' as MuscleGroup,
      'hip_flexors' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'cardio' as MuscleGroup,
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
      'core' as MuscleGroup,
      'glutes' as MuscleGroup,
      'back' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
      'core' as MuscleGroup,
      'hip_flexors' as MuscleGroup,
      'adductors' as MuscleGroup,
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
    muscleGroups: ['core' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup],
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
    muscleGroups: ['core' as MuscleGroup, 'hip_flexors' as MuscleGroup],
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
      'back' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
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
      'back' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'glutes' as MuscleGroup,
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
    muscleGroups: ['back' as MuscleGroup, 'shoulders' as MuscleGroup],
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
    muscleGroups: ['back' as MuscleGroup, 'shoulders' as MuscleGroup],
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
    muscleGroups: ['back' as MuscleGroup, 'shoulders' as MuscleGroup],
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
      'back' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'glutes' as MuscleGroup,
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
      'back' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
      'full_body' as MuscleGroup,
      'cardio' as MuscleGroup,
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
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
      'full_body' as MuscleGroup,
      'cardio' as MuscleGroup,
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
      'full_body' as MuscleGroup,
      'cardio' as MuscleGroup,
      'core' as MuscleGroup,
      'quadriceps' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'hip_flexors' as MuscleGroup,
      'calves' as MuscleGroup,
      'core' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'calves' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'calves' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'adductors' as MuscleGroup,
      'abductors' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'full_body' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'calves' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'glutes' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'abductors' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'glutes' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'abductors' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'calves' as MuscleGroup,
      'quadriceps' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'core' as MuscleGroup,
      'calves' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'calves' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'hamstrings' as MuscleGroup,
      'calves' as MuscleGroup,
      'cardio' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'adductors' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'glutes' as MuscleGroup,
      'calves' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'hip_flexors' as MuscleGroup,
      'calves' as MuscleGroup,
      'core' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'abductors' as MuscleGroup,
      'adductors' as MuscleGroup,
      'core' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'core' as MuscleGroup,
      'chest' as MuscleGroup,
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
      'cardio' as MuscleGroup,
      'glutes' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'core' as MuscleGroup,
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
      'triceps' as MuscleGroup,
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
      'triceps' as MuscleGroup,
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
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
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'chest' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'chest' as MuscleGroup,
      'triceps' as MuscleGroup,
      'back' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'shoulders' as MuscleGroup,
      'triceps' as MuscleGroup,
      'core' as MuscleGroup,
      'full_body' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'quadriceps' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'quadriceps' as MuscleGroup,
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
      'core' as MuscleGroup,
      'glutes' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'mobility' as MuscleGroup,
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
      'core' as MuscleGroup,
      'shoulders' as MuscleGroup,
      'quadriceps' as MuscleGroup,
      'mobility' as MuscleGroup,
    ],
    equipment: ['bodyweight'],
  },
];
