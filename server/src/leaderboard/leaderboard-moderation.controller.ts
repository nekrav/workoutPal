import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { LeaderboardModerationService } from './leaderboard-moderation.service';

@ApiTags('leaderboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/leaderboard')
export class LeaderboardModerationController {
  constructor(private readonly moderation: LeaderboardModerationService) {}

  @Post('players/:id/report')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(204)
  report(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.moderation.report(user.id, id);
  }

  @Put('players/:id/block')
  @HttpCode(204)
  block(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.moderation.block(user.id, id);
  }

  @Delete('players/:id/block')
  @HttpCode(204)
  unblock(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.moderation.unblock(user.id, id);
  }

  @Get('blocked-players')
  blockedPlayers(@CurrentUser() user: AuthenticatedUser) {
    return this.moderation.blockedPlayers(user.id);
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('v1/admin/leaderboard-reports')
export class AdminLeaderboardReportsController {
  constructor(private readonly moderation: LeaderboardModerationService) {}

  @Get()
  pending() {
    return this.moderation.pendingReports();
  }

  @Patch(':id/reviewed')
  @HttpCode(204)
  reviewed(@Param('id') id: string) {
    return this.moderation.markReviewed(id);
  }
}
