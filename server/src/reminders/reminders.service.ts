import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';

import { createId } from '../common/utils/id';
import { Exercise, ReminderPlan } from '../entities';
import { CreateReminderPlanDto } from './dto/create-reminder-plan.dto';
import { ReminderPlanDto } from './dto/reminder-plan.dto';
import { UpdateReminderPlanDto } from './dto/update-reminder-plan.dto';

@Injectable()
export class RemindersService {
  constructor(
    @InjectRepository(ReminderPlan)
    private readonly reminders: Repository<ReminderPlan>,
    @InjectRepository(Exercise)
    private readonly exercises: Repository<Exercise>,
  ) {}

  private toDto(entity: ReminderPlan): ReminderPlanDto {
    const dto: ReminderPlanDto = {
      id: entity.id,
      label: entity.label,
      intervalMinutes: entity.intervalMinutes,
      startTime: entity.startTime,
      endTime: entity.endTime,
      days: entity.days ?? [],
      mode: entity.mode,
      enabled: entity.enabled,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
    if (entity.exerciseId != null) {
      dto.exerciseId = entity.exerciseId;
    }
    if (entity.exerciseIds !== null && entity.exerciseIds !== undefined)
      dto.exerciseIds = entity.exerciseIds;
    return dto;
  }

  async listForUser(userId: string): Promise<ReminderPlanDto[]> {
    const rows = await this.reminders.find({
      where: { ownerId: userId },
      order: { createdAt: 'ASC' },
    });
    return rows.map((row) => this.toDto(row));
  }

  async create(
    userId: string,
    dto: CreateReminderPlanDto,
  ): Promise<ReminderPlanDto> {
    await this.assertExerciseValid(userId, dto);

    const entity = this.reminders.create({
      id: createId('reminder'),
      ownerId: userId,
      label: dto.label,
      intervalMinutes: dto.intervalMinutes,
      startTime: dto.startTime,
      endTime: dto.endTime,
      days: dto.days,
      mode: dto.mode,
      exerciseId: dto.mode === 'exercise' ? (dto.exerciseId ?? null) : null,
      enabled: dto.enabled,
      exerciseIds: dto.exerciseIds ?? null,
    });

    return this.toDto(await this.reminders.save(entity));
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateReminderPlanDto,
  ): Promise<ReminderPlanDto> {
    const entity = await this.getEntityForUser(userId, id);
    const merged = { ...entity, ...dto } as ReminderPlan;
    await this.assertExerciseValid(userId, merged);

    if (dto.label !== undefined) entity.label = dto.label;
    if (dto.intervalMinutes !== undefined) {
      entity.intervalMinutes = dto.intervalMinutes;
    }
    if (dto.startTime !== undefined) entity.startTime = dto.startTime;
    if (dto.endTime !== undefined) entity.endTime = dto.endTime;
    if (dto.days !== undefined) entity.days = dto.days;
    if (dto.mode !== undefined) entity.mode = dto.mode;
    if (dto.exerciseId !== undefined)
      entity.exerciseId = dto.exerciseId ?? null;
    if (dto.enabled !== undefined) entity.enabled = dto.enabled;
    if (dto.exerciseIds !== undefined) entity.exerciseIds = dto.exerciseIds;

    // "random" mode never carries an exercise reference.
    if (entity.mode === 'random') {
      entity.exerciseId = null;
    }

    return this.toDto(await this.reminders.save(entity));
  }

  async setEnabled(
    userId: string,
    id: string,
    enabled: boolean,
  ): Promise<ReminderPlanDto> {
    const entity = await this.getEntityForUser(userId, id);
    entity.enabled = enabled;
    return this.toDto(await this.reminders.save(entity));
  }

  async remove(userId: string, id: string): Promise<void> {
    const entity = await this.getEntityForUser(userId, id);
    await this.reminders.remove(entity);
  }

  countForUser(userId: string): Promise<number> {
    return this.reminders.count({ where: { ownerId: userId } });
  }

  count(): Promise<number> {
    return this.reminders.count();
  }

  private async getEntityForUser(
    userId: string,
    id: string,
  ): Promise<ReminderPlan> {
    const entity = await this.reminders.findOne({
      where: { id, ownerId: userId },
    });
    if (!entity) {
      throw new NotFoundException('Reminder plan not found.');
    }
    return entity;
  }

  /** When in exercise mode, the referenced exercise must be visible to the user. */
  private async assertExerciseValid(
    userId: string,
    plan: {
      mode: string;
      exerciseId?: string | null;
      exerciseIds?: string[] | null;
    },
  ): Promise<void> {
    if (plan.mode === 'exercise' && !plan.exerciseId)
      throw new BadRequestException('Exercise mode requires exerciseId.');
    if (plan.mode === 'ordered' && !plan.exerciseIds?.length)
      throw new BadRequestException(
        'Ordered mode requires a nonempty exercise list.',
      );
    const ids = [
      ...new Set([
        ...(plan.exerciseIds ?? []),
        ...(plan.mode === 'exercise' && plan.exerciseId
          ? [plan.exerciseId]
          : []),
      ]),
    ];
    if (!ids.length) return;

    const exists = await this.exercises
      .createQueryBuilder('exercise')
      .where('exercise.id IN (:...ids)', { ids })
      .andWhere(
        new Brackets((qb) => {
          qb.where('exercise.owner_id IS NULL').orWhere(
            'exercise.owner_id = :userId',
            { userId },
          );
        }),
      )
      .getCount();

    if (exists !== ids.length) {
      throw new BadRequestException(
        `Unknown or inaccessible exercise: ${plan.exerciseId}.`,
      );
    }
  }
}
