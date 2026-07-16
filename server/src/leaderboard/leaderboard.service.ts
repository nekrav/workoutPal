import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SessionLog, User } from '../entities';
import { shiftDateKey, toLocalDateKey } from '../sessions/stats';
import { LeaderboardDto, LeaderboardScope } from './dto/leaderboard.dto';
import {
  buildLeaderboard,
  RankInput,
  rosterAsInputs,
} from './leaderboard.ranking';

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(SessionLog)
    private readonly sessions: Repository<SessionLog>,
  ) {}

  /**
   * Builds the board for a scope. Ranking is server-authoritative: every active
   * user's points are aggregated (all-time, or the trailing 7 days for "week")
   * and ranked in with the demo roster. When a caller is signed in, their own
   * row is flagged and surfaced as `currentUserEntry` even if it falls below the
   * visible top slice.
   */
  async getLeaderboard(
    scope: LeaderboardScope,
    currentUserId: string | null,
  ): Promise<LeaderboardDto> {
    const realPlayers = await this.aggregateRealPlayers(scope, currentUserId);
    const players: RankInput[] = [...rosterAsInputs(scope), ...realPlayers];
    return buildLeaderboard(players, scope);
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
      .groupBy('u.id')
      .addGroupBy('u.display_name');

    if (scope === 'week') {
      const weekStart = shiftDateKey(toLocalDateKey(new Date()), -6);
      qb.leftJoin(
        SessionLog,
        's',
        's.owner_id = u.id AND s.log_date >= :weekStart',
        { weekStart },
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
      name: row.name,
      score: Number(row.score ?? 0),
      isCurrentUser: currentUserId !== null && row.userId === currentUserId,
    }));
  }
}
