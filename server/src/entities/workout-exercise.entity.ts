import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { Exercise } from './exercise.entity';
import { Workout } from './workout.entity';

/**
 * Join row placing an exercise into a workout with per-slot parameters. Mirrors
 * the mobile `workout_exercises` table: a composite (workout, exercise) primary
 * key, an explicit ordering column, and optional sets/reps/rest.
 */
@Entity({ name: 'workout_exercises' })
export class WorkoutExercise {
  @PrimaryColumn({ name: 'workout_id', type: 'varchar', length: 64 })
  workoutId!: string;

  @PrimaryColumn({ name: 'exercise_id', type: 'varchar', length: 128 })
  exerciseId!: string;

  @Column({ name: 'exercise_order', type: 'integer', default: 0 })
  order!: number;

  @Column({ type: 'integer', nullable: true })
  sets!: number | null;

  @Column({ type: 'integer', nullable: true })
  reps!: number | null;

  @Column({ name: 'rest_seconds', type: 'integer', nullable: true })
  restSeconds!: number | null;

  @ManyToOne(() => Workout, (workout) => workout.exercises, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workout_id' })
  workout!: Workout;

  @ManyToOne(() => Exercise, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'exercise_id' })
  exercise!: Exercise;
}
