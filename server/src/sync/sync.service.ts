import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { DataSource } from 'typeorm';
import { isDeepStrictEqual } from 'util';
import { scoreForSession, xpForSession } from '../sessions/stats';
import { SessionsService } from '../sessions/sessions.service';
import { parseWorkoutSync } from './sync.schema';
import { SyncPayload } from './sync.types';

type Stored = { payload: SyncPayload; generated_at: Date; updated_at: Date };
@Injectable()
export class SyncService {
  constructor(
    private readonly db: DataSource,
    private readonly sessions: SessionsService,
  ) {}
  async save(
    userId: string,
    input: unknown,
  ): Promise<{ status: 'synced'; syncedAt: string }> {
    const payload = parseWorkoutSync(input);
    if (payload.account.id !== userId)
      throw new ForbiddenException(
        'Sync account does not match signed-in account.',
      );
    if (Date.parse(payload.generatedAt) > Date.now() + 300000)
      throw new BadRequestException('Sync clock is ahead of server time.');
    return this.db.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `sync:${userId}`,
      ]);
      const [previous]: Stored[] = await manager.query(
        'SELECT * FROM mobile_sync_snapshots WHERE owner_id=$1',
        [userId],
      );
      // Snapshots replace plans (so deletions work), but history is append-only.
      const mergeBy = <T>(
        old: T[] | undefined,
        next: T[] | undefined,
        key: (item: T) => string,
      ): T[] =>
        [
          ...new Map(
            [...(old ?? []), ...(next ?? [])].map((item) => [key(item), item]),
          ).values(),
        ].sort((a, b) => key(a).localeCompare(key(b)));
      const incomingSessions = new Map(
        payload.progress.recentSessions.map((s) => [s.id, s]),
      );
      const merged: SyncPayload = {
        ...previous?.payload,
        ...payload,
        profile: { ...previous?.payload.profile, ...payload.profile },
        progress: {
          ...previous?.payload.progress,
          ...payload.progress,
          recentSessions: mergeBy(
            payload.progress.recentSessions,
            previous?.payload.progress.recentSessions,
            (s) => s.id,
          ).map((s) => {
            const incoming = incomingSessions.get(s.id);
            return incoming?.quantity !== undefined
              ? { ...s, quantity: incoming.quantity }
              : s;
          }),
          exerciseMastery: mergeBy(
            previous?.payload.progress.exerciseMastery,
            payload.progress.exerciseMastery,
            (s) => s.exerciseId,
          ),
          recoveryCheckIns: mergeBy(
            previous?.payload.progress.recoveryCheckIns,
            payload.progress.recoveryCheckIns,
            (s) => s.sessionId,
          ),
        },
      };
      if (
        previous &&
        Date.parse(payload.generatedAt) <= previous.generated_at.getTime()
      ) {
        if (
          Date.parse(payload.generatedAt) === previous.generated_at.getTime() &&
          isDeepStrictEqual(previous.payload, merged)
        )
          return {
            status: 'synced',
            syncedAt: previous.updated_at.toISOString(),
          };
        throw new ConflictException(
          'A newer snapshot is already saved. Fetch it before retrying.',
        );
      }

      // Session identities are namespaced to the authenticated owner. Retries never
      // add points twice, and a client cannot overwrite another user's record.
      for (const session of payload.progress.recentSessions) {
        if (Date.parse(session.completedAt) > Date.now() + 300000)
          throw new BadRequestException('Session completion is in the future.');
        const serverId =
          'sync_' +
          createHash('sha256')
            .update(`${userId}\0${session.id}`)
            .digest('hex')
            .slice(0, 59);
        const completed =
          session.status === 'completed' && session.actualSeconds > 0;
        const xp = completed
          ? xpForSession(session.actualSeconds, () => 1).xp
          : 0;
        const score = completed ? scoreForSession(session.actualSeconds) : 0;
        await manager.query(
          `INSERT INTO session_logs (id,owner_id,exercise_id,exercise_name,planned_seconds,actual_seconds,xp,score,status,started_at,completed_at,log_date)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
          [
            serverId,
            userId,
            session.exerciseId,
            session.exerciseName,
            session.plannedSeconds,
            session.actualSeconds,
            xp,
            score,
            session.status,
            session.startedAt,
            session.completedAt,
            session.logDate,
          ],
        );
      }
      for (const session of payload.progress.recentSessions) {
        if (session.quantity === undefined) continue;
        const serverId =
          'sync_' +
          createHash('sha256')
            .update(`${userId}\0${session.id}`)
            .digest('hex')
            .slice(0, 59);
        await manager.query(
          'UPDATE session_logs SET quantity=$1 WHERE id=$2 AND owner_id=$3',
          [session.quantity, serverId, userId],
        );
      }
      const [saved]: Stored[] = await manager.query(
        `INSERT INTO mobile_sync_snapshots(owner_id,generated_at,payload)
        VALUES ($1,$2,$3::jsonb) ON CONFLICT(owner_id) DO UPDATE SET generated_at=EXCLUDED.generated_at,payload=EXCLUDED.payload,updated_at=now() RETURNING *`,
        [userId, payload.generatedAt, JSON.stringify(merged)],
      );
      return { status: 'synced', syncedAt: saved.updated_at.toISOString() };
    });
  }
  async get(userId: string): Promise<SyncPayload | null> {
    const [stored]: Stored[] = await this.db.query(
      'SELECT * FROM mobile_sync_snapshots WHERE owner_id=$1',
      [userId],
    );
    if (!stored) return null;
    const dayActivity = await this.sessions.dayActivityForUser(userId);
    // Preserve mobile session IDs for restore, return canonical server scores.
    const recentSessions = stored.payload.progress.recentSessions.map((s) => ({
      ...s,
      xp:
        s.status === 'completed' && s.actualSeconds > 0
          ? xpForSession(s.actualSeconds, () => 1).xp
          : 0,
      score:
        s.status === 'completed' && s.actualSeconds > 0
          ? scoreForSession(s.actualSeconds)
          : 0,
    }));
    return {
      ...stored.payload,
      progress: { ...stored.payload.progress, dayActivity, recentSessions },
    };
  }
}
