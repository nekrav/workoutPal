import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SyncService } from './sync.service';

@ApiTags('sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}
  @Post('workout-data')
  @HttpCode(200)
  save(@CurrentUser() user: AuthenticatedUser, @Body() body: unknown) {
    return this.sync.save(user.id, body);
  }
  @Get('workout-data')
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.sync.get(user.id);
  }
}
