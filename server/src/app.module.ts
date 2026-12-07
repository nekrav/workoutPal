import { Module } from '@nestjs/common';
import { LandingModule } from './landing/landing.module';
import { HealthNuggetsModule } from './health-nuggets/health-nuggets.module';
import { SyncModule } from './sync/sync.module';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ValidationPipe } from './common/pipes/validation.pipe';
import { AppConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { ExercisesModule } from './exercises/exercises.module';
import { HealthModule } from './health/health.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { PurchasesModule } from './purchases/purchases.module';
import { RemindersModule } from './reminders/reminders.module';
import { SessionsModule } from './sessions/sessions.module';
import { UsersModule } from './users/users.module';
import { WorkoutsModule } from './workouts/workouts.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    // Baseline rate limiting: 120 requests / minute / IP. Auth routes tighten
    // this further with their own @Throttle.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    AuthModule,
    UsersModule,
    ExercisesModule,
    WorkoutsModule,
    SessionsModule,
    SyncModule,
    RemindersModule,
    LeaderboardModule,
    PurchasesModule,
    AdminModule,
    HealthModule,
    HealthNuggetsModule,
    LandingModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useClass: ValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
