import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, IsNull, Repository } from 'typeorm';

import { createId } from '../common/utils/id';
import { Exercise } from '../entities';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { ExerciseDto } from './dto/exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { toExerciseDto } from './exercise.mapper';

export interface PaginatedExercises {
  items: Exercise[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class ExercisesService {
  constructor(
    @InjectRepository(Exercise)
    private readonly exercises: Repository<Exercise>,
  ) {}

  // -------------------------------------------------------------------------
  // Mobile-facing: the library a user sees = global exercises + their own.
  // -------------------------------------------------------------------------

  async listForUser(userId: string): Promise<ExerciseDto[]> {
    const rows = await this.exercises
      .createQueryBuilder('exercise')
      .where(
        new Brackets((qb) => {
          qb.where('exercise.owner_id IS NULL').orWhere(
            'exercise.owner_id = :userId',
            { userId },
          );
        }),
      )
      .orderBy('LOWER(exercise.name)', 'ASC')
      .getMany();

    return rows.map(toExerciseDto);
  }

  async getForUser(userId: string, id: string): Promise<ExerciseDto> {
    return toExerciseDto(await this.getEntityForUser(userId, id));
  }

  async create(userId: string, dto: CreateExerciseDto): Promise<ExerciseDto> {
    const entity = this.exercises.create({
      id: createId('exercise'),
      name: dto.name,
      description: dto.description ?? '',
      steps: dto.steps ?? [],
      durationMinutes: dto.durationMinutes ?? 0,
      muscleGroups: dto.muscleGroups ?? [],
      equipment: dto.equipment ?? [],
      notes: dto.notes ?? null,
      difficultyLevel: dto.difficultyLevel ?? null,
      regressionId: dto.regressionId ?? null,
      progressionId: dto.progressionId ?? null,
      contraindications: dto.contraindications ?? null,
      ownerId: userId,
    });
    return toExerciseDto(await this.exercises.save(entity));
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateExerciseDto,
  ): Promise<ExerciseDto> {
    const entity = await this.getEntityForUser(userId, id);

    if (entity.ownerId !== userId) {
      throw new ForbiddenException('You can only edit your own exercises.');
    }

    this.applyUpdate(entity, dto);
    return toExerciseDto(await this.exercises.save(entity));
  }

  async remove(userId: string, id: string): Promise<void> {
    const entity = await this.getEntityForUser(userId, id);

    if (entity.ownerId !== userId) {
      throw new ForbiddenException('You can only delete your own exercises.');
    }

    await this.exercises.remove(entity);
  }

  private async getEntityForUser(
    userId: string,
    id: string,
  ): Promise<Exercise> {
    const entity = await this.exercises.findOne({ where: { id } });

    if (!entity || (entity.ownerId !== null && entity.ownerId !== userId)) {
      throw new NotFoundException('Exercise not found.');
    }

    return entity;
  }

  // -------------------------------------------------------------------------
  // Admin-facing
  // -------------------------------------------------------------------------

  async listAll(params: {
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedExercises> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
    const qb = this.exercises
      .createQueryBuilder('exercise')
      .orderBy('LOWER(exercise.name)', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    if (params.search?.trim()) {
      qb.where('exercise.name ILIKE :search', {
        search: `%${params.search.trim()}%`,
      });
    }

    const [items, total] = await qb.getManyAndCount();
    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  count(): Promise<number> {
    return this.exercises.count();
  }

  countGlobal(): Promise<number> {
    return this.exercises.count({ where: { ownerId: IsNull() } });
  }

  async getAny(id: string): Promise<Exercise> {
    const entity = await this.exercises.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException('Exercise not found.');
    }
    return entity;
  }

  async createGlobal(dto: CreateExerciseDto): Promise<Exercise> {
    const entity = this.exercises.create({
      id: createId('exercise'),
      name: dto.name,
      description: dto.description ?? '',
      steps: dto.steps ?? [],
      durationMinutes: dto.durationMinutes ?? 0,
      muscleGroups: dto.muscleGroups ?? [],
      equipment: dto.equipment ?? [],
      notes: dto.notes ?? null,
      difficultyLevel: dto.difficultyLevel ?? null,
      regressionId: dto.regressionId ?? null,
      progressionId: dto.progressionId ?? null,
      contraindications: dto.contraindications ?? null,
      ownerId: null,
    });
    return this.exercises.save(entity);
  }

  async updateAny(id: string, dto: UpdateExerciseDto): Promise<Exercise> {
    const entity = await this.getAny(id);
    this.applyUpdate(entity, dto);
    return this.exercises.save(entity);
  }

  async removeAny(id: string): Promise<void> {
    await this.exercises.remove(await this.getAny(id));
  }

  private applyUpdate(entity: Exercise, dto: UpdateExerciseDto): void {
    if (dto.name !== undefined) entity.name = dto.name;
    if (dto.description !== undefined) entity.description = dto.description;
    if (dto.steps !== undefined) entity.steps = dto.steps;
    if (dto.durationMinutes !== undefined) {
      entity.durationMinutes = dto.durationMinutes;
    }
    if (dto.muscleGroups !== undefined) entity.muscleGroups = dto.muscleGroups;
    if (dto.equipment !== undefined) entity.equipment = dto.equipment;
    if (dto.notes !== undefined) entity.notes = dto.notes ?? null;
    if (dto.difficultyLevel !== undefined)
      entity.difficultyLevel = dto.difficultyLevel;
    if (dto.regressionId !== undefined) entity.regressionId = dto.regressionId;
    if (dto.progressionId !== undefined)
      entity.progressionId = dto.progressionId;
    if (dto.contraindications !== undefined)
      entity.contraindications = dto.contraindications;
  }
}
