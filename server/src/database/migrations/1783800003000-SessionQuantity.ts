import { MigrationInterface, QueryRunner } from 'typeorm';
export class SessionQuantity1783800003000 implements MigrationInterface {
  name = 'SessionQuantity1783800003000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE session_logs ADD COLUMN quantity integer NULL CHECK (quantity >= 0 AND quantity <= 1000000)',
    );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE session_logs DROP COLUMN quantity');
  }
}
