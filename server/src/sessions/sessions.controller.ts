import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateSessionDto } from './dto/create-session.dto';
import { DayActivityDto } from './dto/day-activity.dto';
import { SessionLogDto } from './dto/session-log.dto';
import { StatsDto } from './dto/stats.dto';
import { SessionsService } from './sessions.service';

/** Session logging and progress aggregates for the mobile app. */
@ApiTags('sessions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  @ApiOperation({ summary: 'Log a completed or stopped session.' })
  log(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSessionDto,
  ): Promise<SessionLogDto> {
    return this.sessions.log(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Recent sessions (newest first).' })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  recent(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<SessionLogDto[]> {
    return this.sessions.recentForUser(user.id, limit);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Per-day activity aggregates (oldest first).' })
  activity(@CurrentUser() user: AuthenticatedUser): Promise<DayActivityDto[]> {
    return this.sessions.dayActivityForUser(user.id);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Totals, weekly points and streak.' })
  stats(@CurrentUser() user: AuthenticatedUser): Promise<StatsDto> {
    return this.sessions.statsForUser(user.id);
  }
}
