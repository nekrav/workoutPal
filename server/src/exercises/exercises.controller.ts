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
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { ExerciseDto } from './dto/exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { ExercisesService } from './exercises.service';

/**
 * Exercise library for the mobile app. A user sees the shared seeded library
 * plus any custom exercises they created, and may create/edit/delete their own.
 */
@ApiTags('exercises')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get()
  @ApiOperation({ summary: 'List the caller-visible exercise library.' })
  list(@CurrentUser() user: AuthenticatedUser): Promise<ExerciseDto[]> {
    return this.exercises.listForUser(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a single exercise.' })
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ExerciseDto> {
    return this.exercises.getForUser(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a custom exercise owned by the caller.' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateExerciseDto,
  ): Promise<ExerciseDto> {
    return this.exercises.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: "Update one of the caller's own exercises." })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateExerciseDto,
  ): Promise<ExerciseDto> {
    return this.exercises.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete one of the caller's own exercises." })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.exercises.remove(user.id, id);
  }
}
