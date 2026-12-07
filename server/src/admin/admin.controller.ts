import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import {
  MUSCLE_GROUPS,
  MuscleGroup,
  UserRole,
  UserStatus,
} from '../common/domain/types';
import { CreateExerciseDto } from '../exercises/dto/create-exercise.dto';
import { toExerciseDto } from '../exercises/exercise.mapper';
import { ExercisesService } from '../exercises/exercises.service';
import { LeaderboardScope } from '../leaderboard/dto/leaderboard.dto';
import { LeaderboardService } from '../leaderboard/leaderboard.service';
import { UsersService } from '../users/users.service';
import { AdminService } from './admin.service';
import { AdminSessionGuard } from './guards/admin-session.guard';

/**
 * The server-rendered admin panel. Every route is protected by the
 * cookie-session guard; GET routes render Handlebars views, POST routes perform
 * an action and redirect (Post/Redirect/Get) with a `?msg`/`?err` flash.
 */
@Controller('admin')
@UseGuards(AdminSessionGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly users: UsersService,
    private readonly exercises: ExercisesService,
    private readonly leaderboard: LeaderboardService,
  ) {}

  private base(admin: AuthenticatedUser, req: Request) {
    return {
      admin,
      flashMsg: (req.query.msg as string) ?? null,
      flashErr: (req.query.err as string) ?? null,
    };
  }

  // --- Dashboard ------------------------------------------------------------

  @Get()
  async dashboard(
    @CurrentUser() admin: AuthenticatedUser,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const stats = await this.admin.getDashboard();
    res.render('admin/dashboard', {
      title: 'Dashboard',
      active: 'dashboard',
      ...this.base(admin, req),
      stats,
    });
  }

  // --- Users ----------------------------------------------------------------

  @Get('users')
  async usersList(
    @CurrentUser() admin: AuthenticatedUser,
    @Req() req: Request,
    @Res() res: Response,
    @Query('search') search?: string,
    @Query('page') page?: string,
  ): Promise<void> {
    const result = await this.users.findAll({
      search,
      page: page ? parseInt(page, 10) : 1,
      pageSize: 20,
    });
    res.render('admin/users', {
      title: 'Users',
      active: 'users',
      ...this.base(admin, req),
      users: result.items,
      search: search ?? '',
      page: result.page,
      totalPages: result.totalPages,
      total: result.total,
      prevPage: result.page > 1 ? result.page - 1 : null,
      nextPage: result.page < result.totalPages ? result.page + 1 : null,
    });
  }

  @Get('users/:id')
  async userDetail(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const detail = await this.admin.getUserDetail(id);
    res.render('admin/user-detail', {
      title: detail.user.displayName,
      active: 'users',
      ...this.base(admin, req),
      detail,
      isSelf: detail.user.id === admin.id,
    });
  }

  @Post('users/:id/role')
  async setUserRole(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body('role') role: string,
    @Res() res: Response,
  ): Promise<void> {
    if (id === admin.id && role !== 'admin') {
      return this.redirectUser(res, id, { err: 'You cannot demote yourself.' });
    }
    if (role !== 'user' && role !== 'admin') {
      return this.redirectUser(res, id, { err: 'Invalid role.' });
    }
    await this.users.updateRole(id, role as UserRole);
    this.redirectUser(res, id, { msg: `Role set to ${role}.` });
  }

  @Post('users/:id/status')
  async setUserStatus(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body('status') status: string,
    @Res() res: Response,
  ): Promise<void> {
    if (id === admin.id && status === 'suspended') {
      return this.redirectUser(res, id, {
        err: 'You cannot suspend yourself.',
      });
    }
    if (status !== 'active' && status !== 'suspended') {
      return this.redirectUser(res, id, { err: 'Invalid status.' });
    }
    await this.users.updateStatus(id, status as UserStatus);
    this.redirectUser(res, id, { msg: `Account ${status}.` });
  }

  @Post('users/:id/verify-email')
  async verifyUserEmail(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    const user = await this.users.getByIdOrFail(id);
    await this.users.markEmailVerified(user, new Date());
    this.redirectUser(res, id, {
      msg: 'Email marked as verified. The player now ranks on the leaderboard.',
    });
  }

  @Post('users/:id/password')
  async resetUserPassword(
    @Param('id') id: string,
    @Body('password') password: string,
    @Res() res: Response,
  ): Promise<void> {
    if (!password || password.length < 8) {
      return this.redirectUser(res, id, {
        err: 'Password must be at least 8 characters.',
      });
    }
    await this.users.resetPassword(id, password);
    this.redirectUser(res, id, { msg: 'Password updated.' });
  }

  @Post('users/:id/delete')
  async deleteUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    if (id === admin.id) {
      return this.redirectUser(res, id, {
        err: 'You cannot delete your own account.',
      });
    }
    await this.users.remove(id);
    res.redirect('/admin/users?msg=' + encodeURIComponent('User deleted.'));
  }

  // --- Exercises ------------------------------------------------------------

  @Get('exercises')
  async exercisesList(
    @CurrentUser() admin: AuthenticatedUser,
    @Req() req: Request,
    @Res() res: Response,
    @Query('search') search?: string,
    @Query('page') page?: string,
  ): Promise<void> {
    const result = await this.exercises.listAll({
      search,
      page: page ? parseInt(page, 10) : 1,
      pageSize: 20,
    });
    res.render('admin/exercises', {
      title: 'Exercises',
      active: 'exercises',
      ...this.base(admin, req),
      exercises: result.items.map(toExerciseDto),
      search: search ?? '',
      page: result.page,
      totalPages: result.totalPages,
      total: result.total,
      prevPage: result.page > 1 ? result.page - 1 : null,
      nextPage: result.page < result.totalPages ? result.page + 1 : null,
    });
  }

  @Get('exercises/new')
  newExercise(
    @CurrentUser() admin: AuthenticatedUser,
    @Req() req: Request,
    @Res() res: Response,
  ): void {
    res.render('admin/exercise-form', {
      title: 'New exercise',
      active: 'exercises',
      ...this.base(admin, req),
      muscleGroups: MUSCLE_GROUPS,
      exercise: null,
      isNew: true,
    });
  }

  @Post('exercises')
  async createExercise(
    @Body() body: Record<string, string | string[]>,
    @Res() res: Response,
  ): Promise<void> {
    const dto = this.parseExerciseForm(body);
    const created = await this.exercises.createGlobal(dto);
    res.redirect(
      `/admin/exercises/${created.id}?msg=` +
        encodeURIComponent('Exercise created.'),
    );
  }

  @Get('exercises/:id')
  async exerciseDetail(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const exercise = toExerciseDto(await this.exercises.getAny(id));
    res.render('admin/exercise-form', {
      title: exercise.name,
      active: 'exercises',
      ...this.base(admin, req),
      muscleGroups: MUSCLE_GROUPS,
      exercise,
      isNew: false,
    });
  }

  @Post('exercises/:id')
  async updateExercise(
    @Param('id') id: string,
    @Body() body: Record<string, string | string[]>,
    @Res() res: Response,
  ): Promise<void> {
    const dto = this.parseExerciseForm(body);
    await this.exercises.updateAny(id, dto);
    res.redirect(
      `/admin/exercises/${id}?msg=` + encodeURIComponent('Exercise saved.'),
    );
  }

  @Post('exercises/:id/delete')
  async deleteExercise(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    await this.exercises.removeAny(id);
    res.redirect(
      '/admin/exercises?msg=' + encodeURIComponent('Exercise deleted.'),
    );
  }

  // --- Leaderboard ----------------------------------------------------------

  @Get('leaderboard')
  async leaderboardView(
    @CurrentUser() admin: AuthenticatedUser,
    @Req() req: Request,
    @Res() res: Response,
    @Query('scope') scope?: string,
  ): Promise<void> {
    const resolved: LeaderboardScope = scope === 'allTime' ? 'allTime' : 'week';
    const board = await this.leaderboard.getLeaderboard(resolved, null);
    res.render('admin/leaderboard', {
      title: 'Leaderboard',
      active: 'leaderboard',
      ...this.base(admin, req),
      board,
      scope: resolved,
    });
  }

  // --- Helpers --------------------------------------------------------------

  private redirectUser(
    res: Response,
    id: string,
    flash: { msg?: string; err?: string },
  ): void {
    const query = flash.msg
      ? 'msg=' + encodeURIComponent(flash.msg)
      : 'err=' + encodeURIComponent(flash.err ?? 'Something went wrong.');
    res.redirect(`/admin/users/${id}?${query}`);
  }

  private parseExerciseForm(
    body: Record<string, string | string[]>,
  ): CreateExerciseDto {
    const asString = (value: string | string[] | undefined): string =>
      Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

    const steps = asString(body.steps)
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const equipment = asString(body.equipment)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    // A multi-select posts an array; a single value posts a string.
    const rawGroups = Array.isArray(body.muscleGroups)
      ? body.muscleGroups
      : body.muscleGroups
        ? [body.muscleGroups]
        : [];
    const muscleGroups = rawGroups.filter((group): group is MuscleGroup =>
      (MUSCLE_GROUPS as string[]).includes(group),
    );

    const notes = asString(body.notes).trim();

    return {
      name: asString(body.name).trim(),
      description: asString(body.description).trim(),
      steps,
      durationMinutes: parseInt(asString(body.durationMinutes) || '0', 10) || 0,
      muscleGroups,
      equipment,
      notes: notes || undefined,
    };
  }
}
