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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateExerciseDto } from '../exercises/dto/create-exercise.dto';
import { ExerciseDto } from '../exercises/dto/exercise.dto';
import { UpdateExerciseDto } from '../exercises/dto/update-exercise.dto';
import { toExerciseDto } from '../exercises/exercise.mapper';
import { ExercisesService } from '../exercises/exercises.service';

/**
 * Admin exercise-library management, JSON API. Creates/edits/deletes global
 * (owner-less) library exercises visible to every user.
 */
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('v1/admin/exercises')
export class AdminExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  @Get()
  @ApiOperation({ summary: 'List/search all exercises (paginated).' })
  async list(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const result = await this.exercises.listAll({
      search,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    });
    return {
      items: result.items.map(toExerciseDto),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch a single exercise.' })
  async get(@Param('id') id: string): Promise<ExerciseDto> {
    return toExerciseDto(await this.exercises.getAny(id));
  }

  @Post()
  @ApiOperation({ summary: 'Create a global library exercise.' })
  async create(@Body() dto: CreateExerciseDto): Promise<ExerciseDto> {
    return toExerciseDto(await this.exercises.createGlobal(dto));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update any exercise.' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateExerciseDto,
  ): Promise<ExerciseDto> {
    return toExerciseDto(await this.exercises.updateAny(id, dto));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete any exercise.' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.exercises.removeAny(id);
  }
}
