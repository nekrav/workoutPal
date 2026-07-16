import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateReminderPlanDto } from './dto/create-reminder-plan.dto';
import { ReminderPlanDto } from './dto/reminder-plan.dto';
import {
  SetReminderEnabledDto,
  UpdateReminderPlanDto,
} from './dto/update-reminder-plan.dto';
import { RemindersService } from './reminders.service';

/** Per-user reminder plans for the mobile app. */
@ApiTags('reminders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Get()
  @ApiOperation({ summary: "List the caller's reminder plans (oldest first)." })
  list(@CurrentUser() user: AuthenticatedUser): Promise<ReminderPlanDto[]> {
    return this.reminders.listForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a reminder plan.' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReminderPlanDto,
  ): Promise<ReminderPlanDto> {
    return this.reminders.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a reminder plan.' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateReminderPlanDto,
  ): Promise<ReminderPlanDto> {
    return this.reminders.update(user.id, id, dto);
  }

  @Patch(':id/enabled')
  @ApiOperation({ summary: 'Enable or disable a reminder plan.' })
  setEnabled(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SetReminderEnabledDto,
  ): Promise<ReminderPlanDto> {
    return this.reminders.setEnabled(user.id, id, dto.enabled);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a reminder plan.' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.reminders.remove(user.id, id);
  }
}
