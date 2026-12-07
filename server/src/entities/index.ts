import { Exercise } from './exercise.entity';
import { HealthNuggetCache } from './health-nugget-cache.entity';
import { PremiumEntitlement } from './premium-entitlement.entity';
import { ReminderPlan } from './reminder-plan.entity';
import { SessionLog } from './session-log.entity';
import { User } from './user.entity';
import { WorkoutExercise } from './workout-exercise.entity';
import { WorkoutScheduleItem } from './workout-schedule-item.entity';
import { Workout } from './workout.entity';

export {
  Exercise,
  PremiumEntitlement,
  ReminderPlan,
  SessionLog,
  User,
  Workout,
  WorkoutExercise,
  WorkoutScheduleItem,
};

/** Every entity, for TypeORM registration in one place. */
export const entities = [
  HealthNuggetCache,
  User,
  PremiumEntitlement,
  Exercise,
  Workout,
  WorkoutExercise,
  WorkoutScheduleItem,
  SessionLog,
  ReminderPlan,
];
