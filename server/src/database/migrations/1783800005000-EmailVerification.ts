import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Email verification.
 *
 * Accounts can be created and used without verifying, but only verified
 * accounts rank on the leaderboard. Rows that already exist were created
 * before verification existed and never had a link to click, so they are
 * grandfathered in as verified at their creation time. Without that, every
 * existing player (including the seeded demo roster, whose addresses are not
 * deliverable) would drop off the board the moment this deploys.
 */
export class EmailVerification1783800005000 implements MigrationInterface {
  name = 'EmailVerification1783800005000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "users"
         ADD COLUMN "email_verified_at" timestamptz NULL,
         ADD COLUMN "email_verification_token_hash" varchar(64) NULL,
         ADD COLUMN "email_verification_expires_at" timestamptz NULL,
         ADD COLUMN "email_verification_sent_at" timestamptz NULL`,
    );
    await q.query(
      `CREATE INDEX "idx_users_email_verification_token" ON "users" ("email_verification_token_hash")`,
    );
    await q.query(
      `UPDATE "users" SET "email_verified_at" = "created_at" WHERE "email_verified_at" IS NULL`,
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX "idx_users_email_verification_token"`);
    await q.query(
      `ALTER TABLE "users"
         DROP COLUMN "email_verification_sent_at",
         DROP COLUMN "email_verification_expires_at",
         DROP COLUMN "email_verification_token_hash",
         DROP COLUMN "email_verified_at"`,
    );
  }
}
