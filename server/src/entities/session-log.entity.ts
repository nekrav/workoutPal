import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';

import { SessionStatus } from '../common/domain/types';
import { User } from './user.entity';

/**
 * A completed (or stopped) exercise session. Mirrors the mobile `SessionLog`
 * model and `session_logs` table. Aggregations over these rows drive stats,
 * streaks and the leaderboard, scoped to the owning user.
 */
@Entity({ name: 'session_logs' })
export class SessionLog {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id!: string;

  @Index('idx_session_logs_owner')
  @Column({ name: 'owner_id', type: 'varchar', length: 64 })
  ownerId!: string;

  @ManyToOne(() => User, (user) => user.sessionLogs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: User;

  @Column({ name: 'exercise_id', type: 'varchar', length: 128 })
  exerciseId!: string;

  @Column({ name: 'exercise_name', type: 'varchar', length: 200 })
  exerciseName!: string;

  @Column({ name: 'planned_seconds', type: 'integer', default: 0 })
  plannedSeconds!: number;

  @Column({ name: 'actual_seconds', type: 'integer', default: 0 })
  actualSeconds!: number;

  @Column({ type: 'integer', nullable: true })
  quantity!: number | null;

  @Column({ type: 'integer', default: 0 })
  xp!: number;

  /** Leaderboard points: 10 per minute of exercise. */
  @Column({ type: 'integer', default: 0 })
  score!: number;

  @Column({ type: 'varchar', length: 16 })
  status!: SessionStatus;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'completed_at', type: 'timestamptz' })
  completedAt!: Date;

  /** Local calendar date (YYYY-MM-DD) the session counts toward. */
  @Index('idx_session_logs_log_date')
  @Column({ name: 'log_date', type: 'varchar', length: 10 })
  logDate!: string;
}
