import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { UserRole, UserStatus } from '../common/domain/types';
import { Exercise } from './exercise.entity';
import { ReminderPlan } from './reminder-plan.entity';
import { SessionLog } from './session-log.entity';
import { Workout } from './workout.entity';

/**
 * A WorkoutPal account. Mirrors the mobile app's local `users` table, promoted
 * to the source of truth: it holds the password hash and role, and owns the
 * user's workouts, sessions and reminders so progress can sync across devices
 * and rank on the leaderboard.
 *
 * The public, UI-facing projection of this row is the mobile `Account` type
 * ({ id, email, displayName, createdAt }); secrets never leave the service
 * layer (see UsersService.toAccount).
 */
@Entity({ name: 'users' })
export class User {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id!: string;

  // Stored already-normalized (trimmed + lowercased by the auth service), so a
  // plain unique varchar gives case-insensitive uniqueness without depending on
  // the citext extension being installed.
  @Index('idx_users_email', { unique: true })
  @Column({ type: 'varchar', length: 320, unique: true })
  email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ name: 'display_name', type: 'varchar', length: 120 })
  displayName!: string;

  @Column({ type: 'varchar', length: 16, default: 'user' })
  role!: UserRole;

  @Column({ type: 'varchar', length: 16, default: 'active' })
  status!: UserStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => Workout, (workout) => workout.owner)
  workouts!: Workout[];

  @OneToMany(() => SessionLog, (session) => session.owner)
  sessionLogs!: SessionLog[];

  @OneToMany(() => ReminderPlan, (plan) => plan.owner)
  reminderPlans!: ReminderPlan[];

  @OneToMany(() => Exercise, (exercise) => exercise.owner)
  exercises!: Exercise[];
}
