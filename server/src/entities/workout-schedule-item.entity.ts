import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';

import { Workout } from './workout.entity';

/**
 * A single scheduled occurrence of a workout (a date + time). Mirrors the
 * mobile `workout_schedule` table and its `ScheduledWorkout` model.
 */
@Entity({ name: 'workout_schedule' })
@Index('idx_workout_schedule_date_time', ['scheduledDate', 'scheduledTime'])
export class WorkoutScheduleItem {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id!: string;

  @Index('idx_workout_schedule_workout')
  @Column({ name: 'workout_id', type: 'varchar', length: 64 })
  workoutId!: string;

  /** Local calendar date, `YYYY-MM-DD`. */
  @Column({ name: 'scheduled_date', type: 'varchar', length: 10 })
  scheduledDate!: string;

  /** 24h local time, `HH:MM`. */
  @Column({ name: 'scheduled_time', type: 'varchar', length: 5 })
  scheduledTime!: string;

  @ManyToOne(() => Workout, (workout) => workout.schedule, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workout_id' })
  workout!: Workout;
}
