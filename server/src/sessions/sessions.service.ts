import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { createId } from '../common/utils/id';
import { SessionLog } from '../entities';
import { CreateSessionDto } from './dto/create-session.dto';
import { DayActivityDto } from './dto/day-activity.dto';
import { SessionLogDto } from './dto/session-log.dto';
import { StatsDto } from './dto/stats.dto';
import {
  computeStreak,
  scoreForSession,
  toLocalDateKey,
  weeklyScore,
  xpForSession,
} from './stats';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(SessionLog)
    private readonly sessions: Repository<SessionLog>,
  ) {}

  private toDto(entity: SessionLog): SessionLogDto {
    return {
      id: entity.id,
      exerciseId: entity.exerciseId,
      exerciseName: entity.exerciseName,
      plannedSeconds: entity.plannedSeconds,
      actualSeconds: entity.actualSeconds,
      ...(entity.quantity != null ? { quantity: entity.quantity } : {}),
      xp: entity.xp,
      score: entity.score,
      status: entity.status,
      startedAt: entity.startedAt.toISOString(),
      completedAt: entity.completedAt.toISOString(),
      logDate: entity.logDate,
    };
  }

  /** Records a session, computing XP/points if the client did not supply them. */
  async log(userId: string, dto: CreateSessionDto): Promise<SessionLogDto> {
    const elapsed =
      (Date.parse(dto.completedAt) - Date.parse(dto.startedAt)) / 1000;
    if (
      !Number.isFinite(elapsed) ||
      elapsed < 0 ||
      dto.actualSeconds > elapsed + 5 ||
      dto.actualSeconds > 86400 ||
      Date.parse(dto.completedAt) > Date.now() + 300000
    ) {
      throw new BadRequestException('Invalid session timing.');
    }
    const completed = dto.status === 'completed' && dto.actualSeconds > 0;
    // Client XP (including local ad bonuses) is never trusted by the server.
    const xp = completed ? xpForSession(dto.actualSeconds, () => 1).xp : 0;
    const score = completed ? scoreForSession(dto.actualSeconds) : 0;

    const entity = this.sessions.create({
      id: createId('session'),
      ownerId: userId,
      exerciseId: dto.exerciseId,
      exerciseName: dto.exerciseName,
      plannedSeconds: dto.plannedSeconds,
      actualSeconds: dto.actualSeconds,
      quantity: dto.quantity ?? null,
      xp,
      score,
      status: dto.status,
      startedAt: new Date(dto.startedAt),
      completedAt: new Date(dto.completedAt),
      logDate: dto.logDate,
    });

    return this.toDto(await this.sessions.save(entity));
  }

  async recentForUser(userId: string, limit = 20): Promise<SessionLogDto[]> {
    const rows = await this.sessions.find({
      where: { ownerId: userId },
      order: { completedAt: 'DESC' },
      take: Math.min(200, Math.max(1, limit)),
    });
    return rows.map((row) => this.toDto(row));
  }

  async dayActivityForUser(userId: string): Promise<DayActivityDto[]> {
    const rows = await this.sessions
      .createQueryBuilder('s')
      .select('s.log_date', 'logDate')
      .addSelect(
        "SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END)",
        'completedCount',
      )
      .addSelect('SUM(s.xp)', 'xp')
      .addSelect('SUM(s.score)', 'score')
      .addSelect('SUM(s.actual_seconds)', 'activeSeconds')
      .where('s.owner_id = :userId', { userId })
      .groupBy('s.log_date')
      .orderBy('s.log_date', 'ASC')
      .getRawMany<{
        logDate: string;
        completedCount: string;
        xp: string;
        score: string;
        activeSeconds: string;
      }>();

    return rows.map((row) => ({
      logDate: row.logDate,
      completedCount: Number(row.completedCount ?? 0),
      xp: Number(row.xp ?? 0),
      score: Number(row.score ?? 0),
      activeSeconds: Number(row.activeSeconds ?? 0),
    }));
  }

  async statsForUser(userId: string): Promise<StatsDto> {
    const activity = await this.dayActivityForUser(userId);
    const todayKey = toLocalDateKey(new Date());

    const totals = activity.reduce(
      (acc, day) => {
        acc.totalXp += day.xp;
        acc.totalScore += day.score;
        acc.completedSessions += day.completedCount;
        return acc;
      },
      { totalXp: 0, totalScore: 0, completedSessions: 0 },
    );

    return {
      totalXp: totals.totalXp,
      totalScore: totals.totalScore,
      weeklyScore: weeklyScore(activity, todayKey),
      streak: computeStreak(activity, todayKey),
      completedSessions: totals.completedSessions,
      todayKey,
    };
  }

  /** All-time points for a user — used by the leaderboard (allTime scope). */
  async totalScoreForUser(userId: string): Promise<number> {
    const raw = await this.sessions
      .createQueryBuilder('s')
      .select('COALESCE(SUM(s.score), 0)', 'total')
      .where('s.owner_id = :userId', { userId })
      .getRawOne<{ total: string }>();
    return Number(raw?.total ?? 0);
  }

  /** Trailing-7-day points for a user — used by the leaderboard (week scope). */
  async weeklyScoreForUser(userId: string): Promise<number> {
    const activity = await this.dayActivityForUser(userId);
    return weeklyScore(activity, toLocalDateKey(new Date()));
  }

  // -------------------------------------------------------------------------
  // Admin / dashboard aggregates
  // -------------------------------------------------------------------------

  count(): Promise<number> {
    return this.sessions.count();
  }

  countForUser(userId: string): Promise<number> {
    return this.sessions.count({ where: { ownerId: userId } });
  }

  async totalXpAll(): Promise<number> {
    const raw = await this.sessions
      .createQueryBuilder('s')
      .select('COALESCE(SUM(s.xp), 0)', 'total')
      .getRawOne<{ total: string }>();
    return Number(raw?.total ?? 0);
  }

  async totalScoreAll(): Promise<number> {
    const raw = await this.sessions
      .createQueryBuilder('s')
      .select('COALESCE(SUM(s.score), 0)', 'total')
      .getRawOne<{ total: string }>();
    return Number(raw?.total ?? 0);
  }

  async recentForUserRaw(userId: string, limit = 10): Promise<SessionLog[]> {
    return this.sessions.find({
      where: { ownerId: userId },
      order: { completedAt: 'DESC' },
      take: limit,
    });
  }

  async recentAll(limit = 10): Promise<SessionLog[]> {
    return this.sessions.find({
      order: { completedAt: 'DESC' },
      take: limit,
      relations: ['owner'],
    });
  }
}
