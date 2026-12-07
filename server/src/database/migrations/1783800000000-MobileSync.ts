import { MigrationInterface, QueryRunner } from 'typeorm';

export class MobileSync1783800000000 implements MigrationInterface {
  name = 'MobileSync1783800000000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE mobile_sync_snapshots (
      owner_id varchar(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      generated_at timestamptz NOT NULL,
      payload jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE mobile_sync_snapshots');
  }
}
