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
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { UpdateWorkoutDto } from './dto/update-workout.dto';
import { WorkoutDto } from './dto/workout.dto';
import { WorkoutsService } from './workouts.service';

/** Per-user workout CRUD for the mobile app. */
@ApiTags('workouts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/workouts')
export class WorkoutsController {
  constructor(private readonly workouts: WorkoutsService) {}

  @Get()
  @ApiOperation({ summary: "List the caller's workouts (newest first)." })
  list(@CurrentUser() user: AuthenticatedUser): Promise<WorkoutDto[]> {
    return this.workouts.listForUser(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a single workout.' })
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<WorkoutDto> {
    return this.workouts.getForUser(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a workout with exercises and schedule.' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWorkoutDto,
  ): Promise<WorkoutDto> {
    return this.workouts.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a workout (replaces provided collections).',
  })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateWorkoutDto,
  ): Promise<WorkoutDto> {
    return this.workouts.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a workout.' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.workouts.remove(user.id, id);
  }
}
