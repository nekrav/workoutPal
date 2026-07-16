import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPremiumEntitlements1783700000000 implements MigrationInterface {
  name = 'AddPremiumEntitlements1783700000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "premium_entitlements" (
        "id" varchar(64) NOT NULL,
        "owner_id" varchar(64) NOT NULL,
        "platform" varchar(16) NOT NULL,
        "product_id" varchar(160) NOT NULL,
        "transaction_id" varchar(255) NOT NULL,
        "purchase_token_hash" varchar(64) NOT NULL,
        "active" boolean NOT NULL DEFAULT true,
        "purchased_at" timestamptz NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_premium_entitlements" PRIMARY KEY ("id"),
        CONSTRAINT "FK_premium_entitlements_owner"
          FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "idx_premium_entitlements_owner" ON "premium_entitlements" ("owner_id")',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "idx_premium_entitlements_transaction" ON "premium_entitlements" ("transaction_id")',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "idx_premium_entitlements_token_hash" ON "premium_entitlements" ("purchase_token_hash")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "premium_entitlements"');
  }
}
