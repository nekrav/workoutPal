import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import dataSource from '../data-source';
import { SeedBootstrapModule } from './seed-bootstrap.module';
import { SeedService } from './seed.service';

/**
 * Standalone entrypoint: applies pending migrations, then runs the idempotent
 * seed. Used by `npm run seed` and by the Docker container on startup.
 */
async function bootstrap(): Promise<void> {
  const logger = new Logger('run-seed');

  // 1. Ensure the schema is up to date via migrations.
  await dataSource.initialize();
  const applied = await dataSource.runMigrations();
  logger.log(
    applied.length
      ? `Applied ${applied.length} migration(s): ${applied
          .map((m) => m.name)
          .join(', ')}`
      : 'No pending migrations.',
  );
  await dataSource.destroy();

  // 2. Seed reference and demo data through the DI container.
  const app = await NestFactory.createApplicationContext(SeedBootstrapModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    await app.get(SeedService).run();
  } finally {
    await app.close();
  }
}

bootstrap()
  .then(() => process.exit(0))
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error('Seed failed:', error);
    process.exit(1);
  });
