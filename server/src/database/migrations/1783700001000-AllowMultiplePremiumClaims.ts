import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowMultiplePremiumClaims1783700001000 implements MigrationInterface {
  name = 'AllowMultiplePremiumClaims1783700001000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "idx_premium_entitlements_owner"',
    );
    await queryRunner.query(
      'CREATE INDEX "idx_premium_entitlements_owner" ON "premium_entitlements" ("owner_id")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "idx_premium_entitlements_owner"',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "idx_premium_entitlements_owner" ON "premium_entitlements" ("owner_id")',
    );
  }
}
