import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AdminSeedConfig } from '../../config/configuration';
import { Exercise } from '../../entities';
import { ExercisesService } from '../../exercises/exercises.service';
import { SessionsService } from '../../sessions/sessions.service';
import { toLocalDateKey } from '../../sessions/stats';
import { UsersService } from '../../users/users.service';
import { WorkoutsService } from '../../workouts/workouts.service';
import { bodyweightExercises } from './bodyweight-exercises';

/**
 * Idempotent database seed:
 *  1. the shared bodyweight exercise library (identical to the app's catalog),
 *  2. the bootstrap admin account (from env), and
 *  3. a demo athlete with a starter workout and a few sessions, so the admin
 *     panel and leaderboard have real data to show on first boot.
 *
 * Safe to re-run: existing rows are updated or skipped, never duplicated.
 */
@Injectable()
export class SeedService {
  private readonly logger = new Logger('Seed');

  constructor(
    @InjectRepository(Exercise)
    private readonly exercises: Repository<Exercise>,
    private readonly exercisesService: ExercisesService,
    private readonly users: UsersService,
    private readonly workouts: WorkoutsService,
    private readonly sessions: SessionsService,
    private readonly config: ConfigService,
  ) {}

  async run(): Promise<void> {
    await this.seedExerciseLibrary();
    await this.seedAdmin();
    if (this.config.get<boolean>('seedDemo', false))
      await this.seedDemoAthlete();
    this.logger.log('Seed complete.');
  }

  /** Upserts every library exercise as a global (owner-less) row. */
  async seedExerciseLibrary(): Promise<void> {
    let created = 0;
    for (const seed of bodyweightExercises) {
      const existing = await this.exercises.findOne({ where: { id: seed.id } });
      if (existing) {
        existing.name = seed.name;
        existing.description = seed.description;
        existing.steps = seed.steps;
        existing.durationMinutes = seed.durationMinutes;
        existing.muscleGroups = seed.muscleGroups;
        existing.equipment = seed.equipment ?? [];
        existing.notes = seed.notes ?? null;
        existing.ownerId = null;
        await this.exercises.save(existing);
      } else {
        await this.exercises.save(
          this.exercises.create({
            id: seed.id,
            name: seed.name,
            description: seed.description,
            steps: seed.steps,
            durationMinutes: seed.durationMinutes,
            muscleGroups: seed.muscleGroups,
            equipment: seed.equipment ?? [],
            notes: seed.notes ?? null,
            ownerId: null,
          }),
        );
        created += 1;
      }
    }
    this.logger.log(
      `Exercise library: ${bodyweightExercises.length} total (${created} new).`,
    );
  }

  /** Ensures the configured admin account exists. */
  async seedAdmin(): Promise<void> {
    const admin = this.config.get<AdminSeedConfig>('adminSeed')!;
    const existing = await this.users.findByEmail(admin.email);
    if (existing) {
      if (existing.role !== 'admin') {
        await this.users.updateRole(existing.id, 'admin');
        this.logger.log(`Promoted existing user to admin: ${admin.email}`);
      }
      return;
    }

    // Seeded from trusted config, not a sign-up form: no link to click.
    await this.users.createUser({
      email: admin.email,
      password: admin.password,
      displayName: admin.displayName,
      role: 'admin',
      emailVerified: true,
    });
    this.logger.log(`Created admin account: ${admin.email}`);
  }

  /** Creates a demo user with a starter workout and a short session history. */
  async seedDemoAthlete(): Promise<void> {
    const email = 'demo@repbreak.com';
    if (await this.users.findByEmail(email)) {
      return;
    }

    // Verified up front so the demo athlete shows on the leaderboard.
    const demo = await this.users.createUser({
      email,
      password: 'demopass123',
      displayName: 'Desk Athlete',
      emailVerified: true,
    });

    await this.workouts.create(demo.id, {
      name: 'Starter Full-Body Workout',
      description:
        'A simple desk-break workout for building work-from-home consistency.',
      durationMinutes: 30,
      exercises: [
        {
          exerciseId: 'exercise_bodyweight_push_up',
          order: 1,
          sets: 3,
          reps: 10,
          restSeconds: 60,
        },
        {
          exerciseId: 'exercise_bodyweight_bodyweight_squat',
          order: 2,
          sets: 3,
          reps: 12,
          restSeconds: 60,
        },
      ],
      schedule: [
        { scheduledDate: '2026-05-06', scheduledTime: '08:00' },
        { scheduledDate: '2026-05-08', scheduledTime: '08:00' },
      ],
    });

    // A handful of recent sessions so stats, streaks and the leaderboard show
    // real activity for the demo athlete.
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const catalog = [
      { id: 'exercise_bodyweight_push_up', name: 'Push-Up' },
      { id: 'exercise_bodyweight_bodyweight_squat', name: 'Bodyweight Squat' },
      { id: 'exercise_bodyweight_plank', name: 'Plank' },
    ];

    for (let offset = 0; offset < 4; offset += 1) {
      const started = new Date(now - offset * day - 6 * 60 * 1000);
      const completed = new Date(started.getTime() + 6 * 60 * 1000);
      const exercise = catalog[offset % catalog.length];
      await this.sessions.log(demo.id, {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        plannedSeconds: 360,
        actualSeconds: 360,
        status: 'completed',
        startedAt: started.toISOString(),
        completedAt: completed.toISOString(),
        logDate: toLocalDateKey(started),
      });
    }

    this.logger.log(`Created demo athlete: ${email}`);
  }
}
