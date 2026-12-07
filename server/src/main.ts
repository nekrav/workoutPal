import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { configureViews } from './common/views';
import { AppConfig } from './config/configuration';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: false,
  });
  const logger = new Logger('Bootstrap');
  const config = app.get(ConfigService);
  const appConfig = config.get<AppConfig>('app')!;

  // --- Security & parsing ---------------------------------------------------
  app.useBodyParser('json', { limit: '5mb' });
  // Only the loopback-bound API's single Nginx hop supplies client addresses.
  if (appConfig.env === 'production') app.set('trust proxy', 1);
  app.use(cookieParser());
  // CSP is disabled because the admin panel ships inline styles/handlers; every
  // other Helmet protection stays on.
  app.use(helmet({ contentSecurityPolicy: false }));

  app.enableCors({
    origin: appConfig.corsOrigins,
    credentials: true,
  });

  // --- Server-rendered pages (admin panel, email verification) --------------
  configureViews(app);

  // --- OpenAPI docs at /docs -------------------------------------------------
  const swaggerConfig = new DocumentBuilder()
    .setTitle('RepBreak API')
    .setDescription(
      'Accounts, sync and leaderboard API for the RepBreak mobile app, plus the admin surface.',
    )
    .setVersion('1.0')
    .addServer(config.get<string>('PUBLIC_BASE_PATH') || '/')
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
  logger.log(`RepBreak API listening on http://localhost:${appConfig.port}`);
  logger.log(`  • API docs:    http://localhost:${appConfig.port}/docs`);
  logger.log(`  • Admin panel: http://localhost:${appConfig.port}/admin`);
  logger.log(`  • Health:      http://localhost:${appConfig.port}/health`);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error:', error);
  process.exit(1);
});
