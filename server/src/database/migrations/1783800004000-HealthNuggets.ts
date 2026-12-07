import { MigrationInterface, QueryRunner } from 'typeorm';

export class HealthNuggets1783800004000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "health_nugget_cache" (
      "id" varchar(24) PRIMARY KEY,
      "item" jsonb NOT NULL,
      "fetchedAt" timestamptz NOT NULL
    )`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "health_nugget_cache"');
  }
}
