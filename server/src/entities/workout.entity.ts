import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from './user.entity';
import { WorkoutExercise } from './workout-exercise.entity';
import { WorkoutScheduleItem } from './workout-schedule-item.entity';

/**
 * A workout: a named, ordered collection of exercises with an optional
 * schedule. Mirrors the mobile `Workout` model and its `workouts` table, scoped
 * to an owning user.
 */
@Entity({ name: 'workouts' })
export class Workout {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  name!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column({ name: 'duration_minutes', type: 'integer', default: 0 })
  durationMinutes!: number;

  @Index('idx_workouts_owner')
  @Column({ name: 'owner_id', type: 'varchar', length: 64 })
  ownerId!: string;

  @ManyToOne(() => User, (user) => user.workouts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: User;

  @OneToMany(() => WorkoutExercise, (item) => item.workout, {
    cascade: true,
  })
  exercises!: WorkoutExercise[];

  @OneToMany(() => WorkoutScheduleItem, (item) => item.workout, {
    cascade: true,
  })
  schedule!: WorkoutScheduleItem[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
