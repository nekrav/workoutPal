import { Injectable } from '@nestjs/common';
import { SyncService } from '../sync/sync.service';

import { ExercisesService } from '../exercises/exercises.service';
import { RemindersService } from '../reminders/reminders.service';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../entities';
import { UsersService } from '../users/users.service';
import { WorkoutsService } from '../workouts/workouts.service';

export interface DashboardStats {
  users: number;
  admins: number;
  exercises: number;
  globalExercises: number;
  workouts: number;
  sessions: number;
  reminders: number;
  totalXp: number;
  totalScore: number;
  recentUsers: User[];
  recentSessions: Awaited<ReturnType<SessionsService['recentAll']>>;
}

export interface UserDetail {
  mobileSync: Awaited<ReturnType<SyncService['get']>>;
  user: User;
  stats: Awaited<ReturnType<SessionsService['statsForUser']>>;
  workouts: Awaited<ReturnType<WorkoutsService['listForUser']>>;
  reminders: Awaited<ReturnType<RemindersService['listForUser']>>;
  recentSessions: Awaited<ReturnType<SessionsService['recentForUser']>>;
  counts: { workouts: number; sessions: number; reminders: number };
}

/** Read-side aggregations that power the admin dashboard and user detail view. */
@Injectable()
export class AdminService {
  constructor(
    private readonly users: UsersService,
    private readonly exercises: ExercisesService,
    private readonly workouts: WorkoutsService,
    private readonly sessions: SessionsService,
    private readonly reminders: RemindersService,
    private readonly sync: SyncService,
  ) {}

  async getDashboard(): Promise<DashboardStats> {
    const [
      users,
      admins,
      exercises,
      globalExercises,
      workouts,
      sessions,
      reminders,
      totalXp,
      totalScore,
      recentUsersPage,
      recentSessions,
    ] = await Promise.all([
      this.users.count(),
      this.users.countByRole('admin'),
      this.exercises.count(),
      this.exercises.countGlobal(),
      this.workouts.count(),
      this.sessions.count(),
      this.reminders.count(),
      this.sessions.totalXpAll(),
      this.sessions.totalScoreAll(),
      this.users.findAll({ page: 1, pageSize: 5 }),
      this.sessions.recentAll(8),
    ]);

    return {
      users,
      admins,
      exercises,
      globalExercises,
      workouts,
      sessions,
      reminders,
      totalXp,
      totalScore,
      recentUsers: recentUsersPage.items,
      recentSessions,
    };
  }

  async getUserDetail(id: string): Promise<UserDetail> {
    const user = await this.users.getByIdOrFail(id);
    const [stats, workouts, reminders, recentSessions, sessionCount] =
      await Promise.all([
        this.sessions.statsForUser(id),
        this.workouts.listForUser(id),
        this.reminders.listForUser(id),
        this.sessions.recentForUser(id, 15),
        this.sessions.countForUser(id),
      ]);

    return {
      user,
      mobileSync: await this.sync.get(id),
      stats,
      workouts,
      reminders,
      recentSessions,
      counts: {
        workouts: workouts.length,
        sessions: sessionCount,
        reminders: reminders.length,
      },
    };
  }
}
