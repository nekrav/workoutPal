import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { join } from 'path';

import { registerHbsHelpers } from './admin/hbs-helpers';
import { AppModule } from './app.module';
import { AppConfig } from './config/configuration';

// `hbs` is CommonJS (`module.exports = instance`); import via require so the
// instance methods (registerPartials/registerHelper) are preserved.
import hbs = require('hbs');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: false,
  });
  const logger = new Logger('Bootstrap');
  const config = app.get(ConfigService);
  const appConfig = config.get<AppConfig>('app')!;

  // --- Security & parsing ---------------------------------------------------
  app.use(cookieParser());
  // CSP is disabled because the admin panel ships inline styles/handlers; every
  // other Helmet protection stays on.
  app.use(helmet({ contentSecurityPolicy: false }));

  app.enableCors({
    origin: appConfig.corsOrigins,
    credentials: true,
  });

  // --- Server-rendered admin panel (Handlebars) -----------------------------
  const viewsDir = join(__dirname, 'views');
  app.setBaseViewsDir(viewsDir);
  hbs.registerPartials(join(viewsDir, 'partials'));
  registerHbsHelpers(hbs);
  app.setViewEngine('hbs');

  // --- OpenAPI docs at /docs -------------------------------------------------
  const swaggerConfig = new DocumentBuilder()
    .setTitle('WorkoutPal API')
    .setDescription(
      'Accounts, sync and leaderboard API for the WorkoutPal mobile app, plus the admin surface.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Sign up, sign in, session')
    .addTag('exercises', 'Exercise library')
    .addTag('workouts', 'Workout CRUD')
    .addTag('sessions', 'Session logging and stats')
    .addTag('reminders', 'Reminder plans')
    .addTag('leaderboard', 'Leaderboards')
    .addTag('admin', 'Admin management API')
    .addTag('health', 'Health check')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  app.enableShutdownHooks();

  await app.listen(appConfig.port);
  logger.log(`WorkoutPal API listening on http://localhost:${appConfig.port}`);
  logger.log(`  • API docs:    http://localhost:${appConfig.port}/docs`);
  logger.log(`  • Admin panel: http://localhost:${appConfig.port}/admin`);
  logger.log(`  • Health:      http://localhost:${appConfig.port}/health`);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error:', error);
  process.exit(1);
});
