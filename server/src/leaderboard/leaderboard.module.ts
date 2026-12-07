import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SessionLog, User } from '../entities';
import { LeaderboardController } from './leaderboard.controller';
import { LeaderboardService } from './leaderboard.service';
import {
  AdminLeaderboardReportsController,
  LeaderboardModerationController,
} from './leaderboard-moderation.controller';
import { LeaderboardModerationService } from './leaderboard-moderation.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, SessionLog])],
  controllers: [
    LeaderboardController,
    LeaderboardModerationController,
    AdminLeaderboardReportsController,
  ],
  providers: [LeaderboardService, LeaderboardModerationService],
  exports: [LeaderboardService],
})
export class LeaderboardModule {}
