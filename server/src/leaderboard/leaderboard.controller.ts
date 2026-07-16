import {
  BadRequestException,
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { LeaderboardDto, LeaderboardScope } from './dto/leaderboard.dto';
import { LeaderboardService } from './leaderboard.service';

/**
 * Leaderboards. Mirrors the mobile contract
 *   GET /v1/leaderboard?scope=week|allTime
 * and returns the exact `Leaderboard` shape. Auth is optional: signed-out
 * callers see the board as a preview (no `currentUserEntry`), signed-in callers
 * get their own row flagged.
 */
@ApiTags('leaderboard')
@Controller('v1/leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Fetch the leaderboard for a scope.' })
  @ApiQuery({ name: 'scope', enum: ['week', 'allTime'], required: false })
  get(
    @Query('scope') scope: string = 'week',
    @CurrentUser() user?: AuthenticatedUser,
  ): Promise<LeaderboardDto> {
    if (scope !== 'week' && scope !== 'allTime') {
      throw new BadRequestException('scope must be "week" or "allTime".');
    }
    return this.leaderboard.getLeaderboard(
      scope as LeaderboardScope,
      user?.id ?? null,
    );
  }
}
