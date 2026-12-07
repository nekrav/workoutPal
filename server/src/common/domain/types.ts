/**
 * Domain types shared across the API. These deliberately mirror the mobile
 * app's TypeScript models (see `src/models/*` in the React Native project) so
 * the JSON the API speaks is byte-for-byte compatible with what the app reads.
 */

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'glutes'
  | 'quadriceps'
  | 'hamstrings'
  | 'calves'
  | 'hip_flexors'
  | 'adductors'
  | 'abductors'
  | 'forearms'
  | 'mobility'
  | 'cardio'
  | 'full_body';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
  'hip_flexors',
  'adductors',
  'abductors',
  'forearms',
  'mobility',
  'cardio',
  'full_body',
];

export type SessionStatus = 'completed' | 'stopped';

export type ReminderMode = 'random' | 'ordered' | 'exercise';

/** 0 = Sunday … 6 = Saturday, matching JavaScript's Date.getDay(). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Account roles. `admin` unlocks the management panel and admin APIs. */
export type UserRole = 'user' | 'admin';

/** Account lifecycle. A suspended account cannot authenticate. */
export type UserStatus = 'active' | 'suspended';
