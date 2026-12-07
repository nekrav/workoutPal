import { MigrationInterface, QueryRunner } from 'typeorm';
export class OrderedReminders1783800001000 implements MigrationInterface {
  name = 'OrderedReminders1783800001000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE reminder_plans ADD COLUMN exercise_ids jsonb NULL',
    );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE reminder_plans DROP COLUMN exercise_ids');
  }
}
