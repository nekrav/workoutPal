import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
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

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsersService } from '../users/users.service';
import { SyncService } from '../sync/sync.service';
import {
  AdminUserDto,
  ResetPasswordDto,
  UpdateRoleDto,
  UpdateStatusDto,
} from './dto/admin-user.dto';

/**
 * Admin user management, JSON API. Requires a bearer token belonging to an
 * `admin` account. The panel UI uses the same underlying service.
 */
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('v1/admin/users')
export class AdminUsersController {
  constructor(
    private readonly users: UsersService,
    private readonly sync: SyncService,
  ) {}

  @Get(':id/workout-data')
  @ApiOperation({
    summary: 'Read the latest mobile plans, preferences and progress.',
  })
  async workoutData(@Param('id') id: string) {
    await this.users.getByIdOrFail(id);
    return this.sync.get(id);
  }

  @Get()
  @ApiOperation({ summary: 'List/search users (paginated).' })
  async list(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const result = await this.users.findAll({
      search,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    });
    return {
      items: result.items.map(AdminUserDto.from),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Fetch one user.' })
  async get(@Param('id') id: string): Promise<AdminUserDto> {
    return AdminUserDto.from(await this.users.getByIdOrFail(id));
  }

  @Patch(':id/role')
  @ApiOperation({ summary: "Change a user's role." })
  async setRole(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<AdminUserDto> {
    if (id === actor.id && dto.role !== 'admin') {
      throw new ForbiddenException('You cannot remove your own admin role.');
    }
    return AdminUserDto.from(await this.users.updateRole(id, dto.role));
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate or suspend a user.' })
  async setStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<AdminUserDto> {
    if (id === actor.id && dto.status === 'suspended') {
      throw new ForbiddenException('You cannot suspend your own account.');
    }
    return AdminUserDto.from(await this.users.updateStatus(id, dto.status));
  }

  @Post(':id/verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      "Mark a user's email as verified without the link (support path). Idempotent.",
  })
  async verifyEmail(@Param('id') id: string): Promise<AdminUserDto> {
    const user = await this.users.getByIdOrFail(id);
    return AdminUserDto.from(
      await this.users.markEmailVerified(user, new Date()),
    );
  }

  @Post(':id/reset-password')
  @ApiOperation({ summary: "Set a user's password." })
  async resetPassword(
    @Param('id') id: string,
    @Body() dto: ResetPasswordDto,
  ): Promise<AdminUserDto> {
    return AdminUserDto.from(await this.users.resetPassword(id, dto.password));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a user and all their data.' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    if (id === actor.id) {
      throw new ForbiddenException('You cannot delete your own account.');
    }
    await this.users.remove(id);
  }
}
