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

import { MuscleGroup } from '../common/domain/types';
import { User } from './user.entity';

/**
 * An exercise. Mirrors the mobile `Exercise` model. Seeded library exercises
 * (e.g. `exercise_bodyweight_push_up`) have a null owner and are visible to
 * everyone; a user may also create private custom exercises which carry their
 * `ownerId`.
 *
 * Array-valued fields (steps, muscleGroups, equipment) are stored as `jsonb`,
 * the natural Postgres analogue of the app's `*_json` TEXT columns.
 */
@Entity({ name: 'exercises' })
export class Exercise {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  id!: string;

  @Index('idx_exercises_name')
  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  steps!: string[];

  @Column({ name: 'duration_minutes', type: 'integer', default: 0 })
  durationMinutes!: number;

  @Column({ name: 'muscle_groups', type: 'jsonb', default: () => "'[]'" })
  muscleGroups!: MuscleGroup[];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  equipment!: string[];

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({
    name: 'difficulty_level',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  difficultyLevel!: 'beginner' | 'intermediate' | 'advanced' | null;
  @Column({
    name: 'regression_id',
    type: 'varchar',
    length: 128,
    nullable: true,
  })
  regressionId!: string | null;
  @Column({
    name: 'progression_id',
    type: 'varchar',
    length: 128,
    nullable: true,
  })
  progressionId!: string | null;
  @Column({ type: 'jsonb', nullable: true })
  contraindications!: string[] | null;

  @Index('idx_exercises_owner')
  @Column({ name: 'owner_id', type: 'varchar', length: 64, nullable: true })
  ownerId!: string | null;

  @ManyToOne(() => User, (user) => user.exercises, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'owner_id' })
  owner!: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
