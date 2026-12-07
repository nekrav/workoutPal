import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SessionLog, User } from '../entities';
import { shiftDateKey, toLocalDateKey } from '../sessions/stats';
import { LeaderboardDto, LeaderboardScope } from './dto/leaderboard.dto';
import { buildLeaderboard, RankInput } from './leaderboard.ranking';
import {
  LeaderboardModerationService,
  publicLeaderboardName,
} from './leaderboard-moderation.service';

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(SessionLog)
    private readonly sessions: Repository<SessionLog>,
    private readonly moderation: LeaderboardModerationService,
  ) {}

  /**
   * Builds the board for a scope. Ranking is server-authoritative: every
   * active, email-verified user's points are aggregated (all-time, or the
   * trailing 7 days for "week") and ranked. When a caller is signed in, their
   * own row is flagged and surfaced as `currentUserEntry` even if it falls
   * below the visible top slice — unless they are still unverified, in which
   * case they are absent from the board and `currentUserEntry` is null. The
   * app reads that as "verify your email to compete".
   */
  async getLeaderboard(
    scope: LeaderboardScope,
    currentUserId: string | null,
  ): Promise<LeaderboardDto> {
    const [realPlayers, blocks] = await Promise.all([
      this.aggregateRealPlayers(scope, currentUserId),
      currentUserId ? this.moderation.blockedPlayers(currentUserId) : [],
    ]);
    return {
      ...buildLeaderboard(
        realPlayers,
        scope,
        undefined,
        new Set(blocks.map((block) => block.playerId)),
      ),
      canModerate: currentUserId !== null,
    };
  }

  private async aggregateRealPlayers(
    scope: LeaderboardScope,
    currentUserId: string | null,
  ): Promise<RankInput[]> {
    const qb = this.users
      .createQueryBuilder('u')
      .select('u.id', 'userId')
      .addSelect('u.display_name', 'name')
      .addSelect('COALESCE(SUM(s.score), 0)', 'score')
      .where('u.status = :status', { status: 'active' })
      // Public rank is the one thing that requires a proven email address, so
      // an unverified (possibly mistyped or throwaway) account cannot hold a
      // spot under a name nobody can reach.
      .andWhere('u.email_verified_at IS NOT NULL')
      .groupBy('u.id')
      .addGroupBy('u.display_name')
      .orderBy('u.id', 'ASC');

    if (scope === 'week') {
      const weekStart = shiftDateKey(toLocalDateKey(new Date()), -6);
      qb.leftJoin(
        SessionLog,
        's',
        's.owner_id = u.id AND s.log_date >= :weekStart AND s.log_date <= :today',
        { weekStart, today: toLocalDateKey(new Date()) },
      );
    } else {
      qb.leftJoin(SessionLog, 's', 's.owner_id = u.id');
    }

    const rows = await qb.getRawMany<{
      userId: string;
      name: string;
      score: string;
    }>();

    return rows.map((row) => ({
      ...(currentUserId ? { playerId: row.userId } : {}),
      name: publicLeaderboardName(row.name),
      score: Number(row.score ?? 0),
      isCurrentUser: currentUserId !== null && row.userId === currentUserId,
    }));
  }
}
