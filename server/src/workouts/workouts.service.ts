import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';

import { createId } from '../common/utils/id';
import {
  Exercise,
  PremiumEntitlement,
  Workout,
  WorkoutExercise,
  WorkoutScheduleItem,
} from '../entities';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { UpdateWorkoutDto } from './dto/update-workout.dto';
import { WorkoutDto } from './dto/workout.dto';
import { toWorkoutDto } from './workout.mapper';

const WORKOUT_RELATIONS = ['exercises', 'exercises.exercise', 'schedule'];

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(Workout)
    private readonly workouts: Repository<Workout>,
    @InjectRepository(Exercise)
    private readonly exercises: Repository<Exercise>,
    private readonly dataSource: DataSource,
  ) {}

  async listForUser(userId: string): Promise<WorkoutDto[]> {
    const rows = await this.workouts.find({
      where: { ownerId: userId },
      relations: WORKOUT_RELATIONS,
      order: { createdAt: 'DESC' },
    });
    return rows.map(toWorkoutDto);
  }

  async getForUser(userId: string, id: string): Promise<WorkoutDto> {
    return toWorkoutDto(await this.getEntityForUser(userId, id));
  }

  async create(userId: string, dto: CreateWorkoutDto): Promise<WorkoutDto> {
    await this.assertExercisesVisible(userId, dto);
    const workoutId = createId('workout');

    await this.dataSource.transaction(async (manager) => {
      // Serialize creates per account so parallel requests cannot both slip past
      // the two-workout free limit.
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `workout-limit:${userId}`,
      ]);
      const [workoutCount, premiumCount] = await Promise.all([
        manager.count(Workout, { where: { ownerId: userId } }),
        manager.count(PremiumEntitlement, {
          where: { ownerId: userId, active: true },
        }),
      ]);
      if (workoutCount >= 2 && premiumCount === 0) {
        throw new ForbiddenException(
          'WorkoutPal Premium is required for more than two custom workouts.',
        );
      }

      await manager.save(
        manager.create(Workout, {
          id: workoutId,
          name: dto.name,
          description: dto.description ?? '',
          durationMinutes: dto.durationMinutes ?? 0,
          ownerId: userId,
        }),
      );
      await this.insertChildren(manager, workoutId, dto);
    });

    return this.getForUser(userId, workoutId);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateWorkoutDto,
  ): Promise<WorkoutDto> {
    const workout = await this.getEntityForUser(userId, id);
    await this.assertExercisesVisible(userId, dto);

    await this.dataSource.transaction(async (manager) => {
      if (dto.name !== undefined) workout.name = dto.name;
      if (dto.description !== undefined) workout.description = dto.description;
      if (dto.durationMinutes !== undefined) {
        workout.durationMinutes = dto.durationMinutes;
      }
      await manager.save(workout);

      if (dto.exercises !== undefined) {
        await manager.delete(WorkoutExercise, { workoutId: id });
      }
      if (dto.schedule !== undefined) {
        await manager.delete(WorkoutScheduleItem, { workoutId: id });
      }
      await this.insertChildren(manager, id, dto);
    });

    return this.getForUser(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const workout = await this.getEntityForUser(userId, id);
    await this.workouts.remove(workout);
  }

  countForUser(userId: string): Promise<number> {
    return this.workouts.count({ where: { ownerId: userId } });
  }

  count(): Promise<number> {
    return this.workouts.count();
  }

  // -------------------------------------------------------------------------
  // Internals
  // -------------------------------------------------------------------------

  private async getEntityForUser(userId: string, id: string): Promise<Workout> {
    const workout = await this.workouts.findOne({
      where: { id, ownerId: userId },
      relations: WORKOUT_RELATIONS,
    });
    if (!workout) {
      throw new NotFoundException('Workout not found.');
    }
    return workout;
  }

  /**
   * Ensures every referenced exercise exists and is visible to the user (global
   * library or their own), and that none is referenced twice. Runs before any
   * write so a bad reference fails with a clear 400 rather than an FK error.
   */
  private async assertExercisesVisible(
    userId: string,
    dto: CreateWorkoutDto | UpdateWorkoutDto,
  ): Promise<void> {
    if (!dto.exercises || dto.exercises.length === 0) {
      return;
    }

    const ids = dto.exercises.map((item) => item.exerciseId);
    const unique = new Set(ids);
    if (unique.size !== ids.length) {
      throw new BadRequestException(
        'An exercise may only appear once per workout.',
      );
    }

    const visible = await this.exercises
      .createQueryBuilder('exercise')
      .where('exercise.id IN (:...ids)', { ids: [...unique] })
      .andWhere(
        new Brackets((qb) => {
          qb.where('exercise.owner_id IS NULL').orWhere(
            'exercise.owner_id = :userId',
            { userId },
          );
        }),
      )
      .getMany();

    if (visible.length !== unique.size) {
      const found = new Set(visible.map((exercise) => exercise.id));
      const missing = [...unique].filter((id) => !found.has(id));
      throw new BadRequestException(
        `Unknown or inaccessible exercise(s): ${missing.join(', ')}.`,
      );
    }
  }

  private async insertChildren(
    manager: DataSource['manager'],
    workoutId: string,
    dto: CreateWorkoutDto | UpdateWorkoutDto,
  ): Promise<void> {
    if (dto.exercises) {
      for (const item of dto.exercises) {
        await manager.save(
          manager.create(WorkoutExercise, {
            workoutId,
            exerciseId: item.exerciseId,
            order: item.order,
            sets: item.sets ?? null,
            reps: item.reps ?? null,
            restSeconds: item.restSeconds ?? null,
          }),
        );
      }
    }

    if (dto.schedule) {
      for (const item of dto.schedule) {
        await manager.save(
          manager.create(WorkoutScheduleItem, {
            id: createId('schedule'),
            workoutId,
            scheduledDate: item.scheduledDate,
            scheduledTime: item.scheduledTime,
          }),
        );
      }
    }
  }
}
