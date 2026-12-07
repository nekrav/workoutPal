import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ReminderMode, Weekday } from '../common/domain/types';
import { User } from './user.entity';

/**
 * A movement-reminder plan (the app nudges the user to move on an interval
 * within a daily window on chosen weekdays). Mirrors the mobile `ReminderPlan`
 * model and `reminder_plans` table, scoped to the owning user.
 */
@Entity({ name: 'reminder_plans' })
export class ReminderPlan {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id!: string;

  @Index('idx_reminder_plans_owner')
  @Column({ name: 'owner_id', type: 'varchar', length: 64 })
  ownerId!: string;

  @ManyToOne(() => User, (user) => user.reminderPlans, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: User;

  @Column({ type: 'varchar', length: 120 })
  label!: string;

  @Column({ name: 'interval_minutes', type: 'integer' })
  intervalMinutes!: number;

  /** Work-window start, 24h "HH:MM". */
  @Column({ name: 'start_time', type: 'varchar', length: 5 })
  startTime!: string;

  /** Work-window end, 24h "HH:MM". */
  @Column({ name: 'end_time', type: 'varchar', length: 5 })
  endTime!: string;

  /** Active weekdays, 0 (Sun) … 6 (Sat). */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  days!: Weekday[];

  @Column({ type: 'varchar', length: 16, default: 'random' })
  mode!: ReminderMode;

  /** Set when mode is "exercise"; ignored for "random". */
  @Column({ name: 'exercise_id', type: 'varchar', length: 128, nullable: true })
  exerciseId!: string | null;

  @Column({ name: 'exercise_ids', type: 'jsonb', nullable: true })
  exerciseIds!: string[] | null;

  @Column({ type: 'boolean', default: true })
  enabled!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
