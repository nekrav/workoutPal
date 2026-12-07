import { MigrationInterface, QueryRunner } from 'typeorm';

export class LeaderboardModeration1783800006000 implements MigrationInterface {
  name = 'LeaderboardModeration1783800006000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE leaderboard_blocks (
      owner_id varchar(64) REFERENCES users(id) ON DELETE CASCADE,
      target_id varchar(64) REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (owner_id, target_id), CHECK (owner_id <> target_id)
    )`);
    await q.query(
      `CREATE INDEX leaderboard_blocks_target ON leaderboard_blocks (target_id)`,
    );
    await q.query(`CREATE TABLE leaderboard_reports (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      reporter_id varchar(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_id varchar(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reported_name varchar(120) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT NOW(),
      reviewed_at timestamptz,
      UNIQUE (reporter_id, target_id, reported_name), CHECK (reporter_id <> target_id)
    )`);
    await q.query(
      `CREATE INDEX leaderboard_reports_target ON leaderboard_reports (target_id)`,
    );
    await q.query(
      `CREATE INDEX leaderboard_reports_pending ON leaderboard_reports (id) WHERE reviewed_at IS NULL`,
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query('DROP TABLE leaderboard_reports');
    await q.query('DROP TABLE leaderboard_blocks');
  }
}
