import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1783624329814 implements MigrationInterface {
  name = 'InitialSchema1783624329814';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reminder_plans" ("id" character varying(64) NOT NULL, "owner_id" character varying(64) NOT NULL, "label" character varying(120) NOT NULL, "interval_minutes" integer NOT NULL, "start_time" character varying(5) NOT NULL, "end_time" character varying(5) NOT NULL, "days" jsonb NOT NULL DEFAULT '[]', "mode" character varying(16) NOT NULL DEFAULT 'random', "exercise_id" character varying(128), "enabled" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_34ff003f74a562e606b12b8c6a8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_reminder_plans_owner" ON "reminder_plans" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "session_logs" ("id" character varying(64) NOT NULL, "owner_id" character varying(64) NOT NULL, "exercise_id" character varying(128) NOT NULL, "exercise_name" character varying(200) NOT NULL, "planned_seconds" integer NOT NULL DEFAULT '0', "actual_seconds" integer NOT NULL DEFAULT '0', "xp" integer NOT NULL DEFAULT '0', "score" integer NOT NULL DEFAULT '0', "status" character varying(16) NOT NULL, "started_at" TIMESTAMP WITH TIME ZONE NOT NULL, "completed_at" TIMESTAMP WITH TIME ZONE NOT NULL, "log_date" character varying(10) NOT NULL, CONSTRAINT "PK_c207b11fec303a8c7f04cab22c9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_session_logs_owner" ON "session_logs" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_session_logs_log_date" ON "session_logs" ("log_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "workout_exercises" ("workout_id" character varying(64) NOT NULL, "exercise_id" character varying(128) NOT NULL, "exercise_order" integer NOT NULL DEFAULT '0', "sets" integer, "reps" integer, "rest_seconds" integer, CONSTRAINT "PK_3d4f5ad8b5eb141790d8ce1ceab" PRIMARY KEY ("workout_id", "exercise_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "workout_schedule" ("id" character varying(64) NOT NULL, "workout_id" character varying(64) NOT NULL, "scheduled_date" character varying(10) NOT NULL, "scheduled_time" character varying(5) NOT NULL, CONSTRAINT "PK_077f11c07c08c8a381b7a55ed94" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_workout_schedule_workout" ON "workout_schedule" ("workout_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_workout_schedule_date_time" ON "workout_schedule" ("scheduled_date", "scheduled_time") `,
    );
    await queryRunner.query(
      `CREATE TABLE "workouts" ("id" character varying(64) NOT NULL, "name" character varying(200) NOT NULL, "description" text NOT NULL DEFAULT '', "duration_minutes" integer NOT NULL DEFAULT '0', "owner_id" character varying(64) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5b2319bf64a674d40237dbb1697" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_workouts_owner" ON "workouts" ("owner_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" character varying(64) NOT NULL, "email" character varying(320) NOT NULL, "password_hash" character varying(255) NOT NULL, "display_name" character varying(120) NOT NULL, "role" character varying(16) NOT NULL DEFAULT 'user', "status" character varying(16) NOT NULL DEFAULT 'active', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_users_email" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE TABLE "exercises" ("id" character varying(128) NOT NULL, "name" character varying(200) NOT NULL, "description" text NOT NULL DEFAULT '', "steps" jsonb NOT NULL DEFAULT '[]', "duration_minutes" integer NOT NULL DEFAULT '0', "muscle_groups" jsonb NOT NULL DEFAULT '[]', "equipment" jsonb NOT NULL DEFAULT '[]', "notes" text, "owner_id" character varying(64), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c4c46f5fa89a58ba7c2d894e3c3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_exercises_name" ON "exercises" ("name") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_exercises_owner" ON "exercises" ("owner_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "reminder_plans" ADD CONSTRAINT "FK_c4cbe8218d964db2961363bac65" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "session_logs" ADD CONSTRAINT "FK_4dafe359eb244b6edc9151e81fe" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" ADD CONSTRAINT "FK_7e6040e931b008308aaddbb7d32" FOREIGN KEY ("workout_id") REFERENCES "workouts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" ADD CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_schedule" ADD CONSTRAINT "FK_31509680edf65983509e254fed1" FOREIGN KEY ("workout_id") REFERENCES "workouts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workouts" ADD CONSTRAINT "FK_fdf30290197c14bf28e2f85d434" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "exercises" ADD CONSTRAINT "FK_6517cc1e7dbb2a4fe347047f08b" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "exercises" DROP CONSTRAINT "FK_6517cc1e7dbb2a4fe347047f08b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workouts" DROP CONSTRAINT "FK_fdf30290197c14bf28e2f85d434"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_schedule" DROP CONSTRAINT "FK_31509680edf65983509e254fed1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" DROP CONSTRAINT "FK_9a0656f321d9a96de2eb685e85a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workout_exercises" DROP CONSTRAINT "FK_7e6040e931b008308aaddbb7d32"`,
    );
    await queryRunner.query(
      `ALTER TABLE "session_logs" DROP CONSTRAINT "FK_4dafe359eb244b6edc9151e81fe"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reminder_plans" DROP CONSTRAINT "FK_c4cbe8218d964db2961363bac65"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_exercises_owner"`);
    await queryRunner.query(`DROP INDEX "public"."idx_exercises_name"`);
    await queryRunner.query(`DROP TABLE "exercises"`);
    await queryRunner.query(`DROP INDEX "public"."idx_users_email"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP INDEX "public"."idx_workouts_owner"`);
    await queryRunner.query(`DROP TABLE "workouts"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_workout_schedule_date_time"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_workout_schedule_workout"`,
    );
    await queryRunner.query(`DROP TABLE "workout_schedule"`);
    await queryRunner.query(`DROP TABLE "workout_exercises"`);
    await queryRunner.query(`DROP INDEX "public"."idx_session_logs_log_date"`);
    await queryRunner.query(`DROP INDEX "public"."idx_session_logs_owner"`);
    await queryRunner.query(`DROP TABLE "session_logs"`);
    await queryRunner.query(`DROP INDEX "public"."idx_reminder_plans_owner"`);
    await queryRunner.query(`DROP TABLE "reminder_plans"`);
  }
}
