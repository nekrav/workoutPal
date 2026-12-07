import { Module } from '@nestjs/common';
import { SyncModule } from '../sync/sync.module';

import { AuthModule } from '../auth/auth.module';
import { ExercisesModule } from '../exercises/exercises.module';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { RemindersModule } from '../reminders/reminders.module';
import { SessionsModule } from '../sessions/sessions.module';
import { UsersModule } from '../users/users.module';
import { WorkoutsModule } from '../workouts/workouts.module';
import { AdminAuthController } from './admin-auth.controller';
import { AdminExercisesController } from './admin-exercises.controller';
import { AdminUsersController } from './admin-users.controller';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminSessionGuard } from './guards/admin-session.guard';

/**
 * The admin surface: a JSON API (`/v1/admin/*`, bearer + admin role) and a
 * server-rendered panel (`/admin/*`, cookie session). Both reuse the same
 * domain services.
 */
@Module({
  imports: [
    AuthModule,
    UsersModule,
    ExercisesModule,
    WorkoutsModule,
    SessionsModule,
    SyncModule,
    RemindersModule,
    LeaderboardModule,
  ],
  controllers: [
    AdminAuthController,
    AdminController,
    AdminUsersController,
    AdminExercisesController,
  ],
  providers: [AdminService, AdminSessionGuard],
})
export class AdminModule {}
