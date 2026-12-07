import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class LeaderboardModerationService {
  constructor(private readonly db: DataSource) {}

  private validatePair(owner: string, target: string): void {
    if (!/^[\w-]{1,64}$/.test(target) || owner === target) {
      throw new BadRequestException('Choose another leaderboard player.');
    }
  }

  async report(owner: string, target: string): Promise<void> {
    this.validatePair(owner, target);
    const [result] = await this.db.query(
      `WITH target AS (
        SELECT id, display_name FROM users
        WHERE id = $2 AND status = 'active' AND email_verified_at IS NOT NULL
      ), inserted AS (
        INSERT INTO leaderboard_reports (reporter_id, target_id, reported_name)
        SELECT $1, id, display_name FROM target ON CONFLICT DO NOTHING
      ) SELECT EXISTS (SELECT 1 FROM target) AS found`,
      [owner, target],
    );
    if (!result.found) {
      throw new NotFoundException('Leaderboard player not found.');
    }
  }

  async block(owner: string, target: string): Promise<void> {
    this.validatePair(owner, target);
    const [result] = await this.db.query(
      `WITH target AS (SELECT id FROM users WHERE id = $2), inserted AS (
        INSERT INTO leaderboard_blocks (owner_id, target_id)
        SELECT $1, id FROM target ON CONFLICT DO NOTHING
      ) SELECT EXISTS (SELECT 1 FROM target) AS found`,
      [owner, target],
    );
    if (!result.found) {
      throw new NotFoundException('Leaderboard player not found.');
    }
  }

  async unblock(owner: string, target: string): Promise<void> {
    this.validatePair(owner, target);
    await this.db.query(
      'DELETE FROM leaderboard_blocks WHERE owner_id = $1 AND target_id = $2',
      [owner, target],
    );
  }

  async blockedPlayers(
    owner: string,
  ): Promise<{ playerId: string; name: string }[]> {
    const rows: { playerId: string; name: string }[] = await this.db.query(
      `SELECT u.id AS "playerId", u.display_name AS name FROM leaderboard_blocks b
       JOIN users u ON u.id = b.target_id WHERE b.owner_id = $1 ORDER BY u.display_name, u.id`,
      [owner],
    );
    return rows.map((row) => ({
      ...row,
      name: publicLeaderboardName(row.name),
    }));
  }

  async pendingReports() {
    return this.db.query(
      `SELECT id::text, target_id AS "playerId", reported_name AS "reportedName",
              created_at AS "reportedAt"
       FROM leaderboard_reports WHERE reviewed_at IS NULL ORDER BY id LIMIT 100`,
    );
  }

  async markReviewed(id: string): Promise<void> {
    if (!/^[1-9]\d{0,17}$/.test(id)) {
      throw new BadRequestException('Invalid report ID.');
    }
    const [result] = await this.db.query(
      `WITH changed AS (
        UPDATE leaderboard_reports SET reviewed_at = COALESCE(reviewed_at, NOW())
        WHERE id = $1 RETURNING id
      ) SELECT EXISTS (SELECT 1 FROM changed) AS found`,
      [id],
    );
    if (!result.found) throw new NotFoundException('Report not found.');
  }
}

/** Fall back safely without editing private profiles or exposing disallowed text publicly. */
export function publicLeaderboardName(value: string): string {
  const name = value.normalize('NFKC').trim();
  const normalized = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '');
  const blocked = /\b(?:fuck\w*|shit\w*|bitch\w*|cunt\w*|nigg\w*|fagg\w*)\b/i;
  return name &&
    /^[\p{L}\p{M}\p{N} .·'’“”_-]+$/u.test(name) &&
    !blocked.test(normalized)
    ? name
    : 'RepBreak player';
}
