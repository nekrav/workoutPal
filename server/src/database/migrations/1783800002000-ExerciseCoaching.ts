import { MigrationInterface, QueryRunner } from 'typeorm';
export class ExerciseCoaching1783800002000 implements MigrationInterface {
  name = 'ExerciseCoaching1783800002000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE exercises ADD COLUMN difficulty_level varchar(16), ADD COLUMN regression_id varchar(128), ADD COLUMN progression_id varchar(128), ADD COLUMN contraindications jsonb`,
    );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE exercises DROP COLUMN difficulty_level, DROP COLUMN regression_id, DROP COLUMN progression_id, DROP COLUMN contraindications`,
    );
  }
}
