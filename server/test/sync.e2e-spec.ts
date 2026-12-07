import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { dataSourceOptions } from '../src/database/data-source';
import { UsersService } from '../src/users/users.service';

// Run only against the explicitly isolated DB. Never seed or migrate an unknown DB.
describe('mobile sync integration', () => {
  let app: INestApplication;
  let token: string;
  let account: { id: string; email: string; displayName: string };
  let secondToken: string;
  const now = '2026-01-02T12:00:00.000Z';
  const payload = () => ({
    schemaVersion: 1,
    generatedAt: now,
    account,
    profile: {
      dailyGoal: 3,
      onboardingAssessment: null,
      themeMode: 'dark',
      weeklyMuscleFocus: [{ weekStart: '2025-12-29', muscleGroups: ['chest'] }],
    },
    progress: {
      dayActivity: [],
      recentSessions: [
        {
          id: 'local-session',
          exerciseId: 'push-up',
          exerciseName: 'Push-Up',
          plannedSeconds: 60,
          actualSeconds: 60,
          xp: 999999,
          score: 999999,
          status: 'completed',
          startedAt: '2026-01-02T09:00:00Z',
          completedAt: '2026-01-02T09:01:00Z',
          logDate: '2026-01-02',
        },
      ],
      exerciseMastery: [
        {
          exerciseId: 'push-up',
          completedCount: 1,
          cleanStreak: 1,
          bestSeconds: 60,
          progressionReady: false,
          lastCompletedAt: now,
        },
      ],
      recoveryCheckIns: [
        {
          id: 'recovery',
          sessionId: 'local-session',
          exerciseId: 'push-up',
          painLevel: 'none',
          energyLevel: 'better',
          createdAt: now,
        },
      ],
    },
    plans: [
      {
        id: 'daily-plan',
        dateKey: '2026-01-02',
        label: 'Chest day',
        startTime: '09:00',
        endTime: '17:00',
        reminderIntervalMinutes: 60,
        recurrence: 'daily',
        notificationSound: 'silent',
        enabled: true,
        exercises: [
          { exerciseId: 'push-up', durationSeconds: 60, sets: 3, order: 0 },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ],
  });
  beforeAll(async () => {
    if (
      process.env.DATABASE_NAME !== 'repbreak_sync_test' ||
      process.env.DATABASE_PORT !== '55439'
    )
      throw new Error('Requires isolated repbreak_sync_test on 55439');
    const db = new DataSource({ ...dataSourceOptions, synchronize: false });
    await db.initialize();
    await db.runMigrations();
    await db.destroy();
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
    for (const n of [1, 2]) {
      const r = await request(app.getHttpServer())
        .post('/v1/auth/signup')
        .send({
          email: `sync${n}_${Date.now()}@example.com`,
          password: 'test-only-password',
          displayName: `Sync ${n}`,
        })
        .expect(201);
      if (n === 1) {
        token = r.body.token;
        account = {
          id: r.body.account.id,
          email: r.body.account.email,
          displayName: r.body.account.displayName,
        };
      } else secondToken = r.body.token;
    }
  }, 30000);
  afterAll(async () => {
    await app?.close();
  });

  it('deletes only the bearer account, cascades its synced data, and rejects its old token', async () => {
    const http = request(app.getHttpServer());
    await http.delete('/v1/auth/me').expect(401);
    const { body } = await http
      .post('/v1/auth/signup')
      .send({
        email: `delete_${Date.now()}@example.com`,
        password: 'test-only-password',
        displayName: 'Deletion test',
      })
      .expect(201);
    const owner = body.account;
    const bearer = { type: 'bearer' as const };
    const users = app.get(UsersService);
    const stale = await users.getByIdOrFail(owner.id);
    const db = app.get(DataSource);

    const cookie = `admin_session=${body.token}`;
    await http.get('/v1/auth/me').set('Cookie', cookie).expect(200);
    await http.delete('/v1/auth/me').set('Cookie', cookie).expect(401);

    await users.updateRole(owner.id, 'admin');
    await http.delete('/v1/auth/me').auth(body.token, bearer).expect(403);
    await users.updateRole(owner.id, 'user');

    await http
      .post('/v1/sync/workout-data')
      .auth(body.token, bearer)
      .send({
        ...payload(),
        account: {
          id: owner.id,
          email: owner.email,
          displayName: owner.displayName,
        },
      })
      .expect(200);
    const ownedRows = async (table: 'mobile_sync_snapshots' | 'session_logs') =>
      db.query(`SELECT owner_id FROM ${table} WHERE owner_id = $1`, [owner.id]);
    expect(await ownedRows('mobile_sync_snapshots')).toHaveLength(1);
    expect(await ownedRows('session_logs')).toHaveLength(1);
    await http
      .delete('/v1/auth/me')
      .auth(body.token, bearer)
      .send({ id: account.id })
      .expect(204);

    expect(await users.findById(owner.id)).toBeNull();
    expect(await ownedRows('mobile_sync_snapshots')).toHaveLength(0);
    expect(await ownedRows('session_logs')).toHaveLength(0);
    await http.get('/v1/auth/me').auth(body.token, bearer).expect(401);
    await http.get('/v1/auth/me').auth(token, bearer).expect(200);
    await expect(
      users.markEmailVerified(stale, new Date()),
    ).rejects.toMatchObject({ status: 404 });
    expect(await users.findById(owner.id)).toBeNull();
  });
  it('persists the new mobile state, reads it back and scores sessions once', async () => {
    const post = () =>
      request(app.getHttpServer())
        .post('/v1/sync/workout-data')
        .auth(token, { type: 'bearer' })
        .send(payload());
    await post().expect(200);
    await post().expect(200);
    const read = await request(app.getHttpServer())
      .get('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(read.body.profile).toEqual(payload().profile);
    expect(read.body.plans).toEqual(payload().plans);
    expect(read.body.progress.exerciseMastery).toEqual(
      payload().progress.exerciseMastery,
    );
    expect(read.body.progress.recoveryCheckIns).toEqual(
      payload().progress.recoveryCheckIns,
    );
    const stats = await request(app.getHttpServer())
      .get('/v1/sessions/stats')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(stats.body.totalScore).toBe(10);
    expect(stats.body.completedSessions).toBe(1);
    expect(stats.body.totalXp).toBeLessThan(100);
  });
  it('creates ordered reminders, preserves order, and rejects inaccessible or empty lists', async () => {
    const exerciseIds: string[] = [];
    for (const name of ['One', 'Two']) {
      const r = await request(app.getHttpServer())
        .post('/v1/exercises')
        .auth(token, { type: 'bearer' })
        .send({
          name,
          description: '',
          durationMinutes: 1,
          muscleGroups: ['chest'],
          steps: [],
        })
        .expect(201);
      exerciseIds.push(r.body.id);
    }
    const body = {
      label: 'Ordered',
      intervalMinutes: 60,
      startTime: '09:00',
      endTime: '17:00',
      days: [1, 2],
      mode: 'ordered',
      exerciseIds: exerciseIds.slice().reverse(),
      enabled: true,
    };
    const r = await request(app.getHttpServer())
      .post('/v1/reminders')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(201);
    expect(r.body.exerciseIds).toEqual(body.exerciseIds);
    await request(app.getHttpServer())
      .patch(`/v1/reminders/${r.body.id}`)
      .auth(token, { type: 'bearer' })
      .send({ exerciseIds: [] })
      .expect(400);
    await request(app.getHttpServer())
      .post('/v1/reminders')
      .auth(secondToken, { type: 'bearer' })
      .send(body)
      .expect(400);
    const random = await request(app.getHttpServer())
      .patch(`/v1/reminders/${r.body.id}`)
      .auth(token, { type: 'bearer' })
      .send({ mode: 'random' })
      .expect(200);
    expect(random.body.exerciseIds).toEqual(body.exerciseIds);
  });
  it('ignores forged points on the session endpoint and excludes synthetic competitors', async () => {
    const session = payload().progress.recentSessions[0];
    const r = await request(app.getHttpServer())
      .post('/v1/sessions')
      .auth(token, { type: 'bearer' })
      .send(session)
      .expect(201);
    expect(r.body.score).toBe(10);
    expect(r.body.xp).toBeLessThan(100);
    const stopped = await request(app.getHttpServer())
      .post('/v1/sessions')
      .auth(token, { type: 'bearer' })
      .send({ ...session, status: 'stopped' })
      .expect(201);
    expect(stopped.body.score).toBe(0);
    expect(stopped.body.xp).toBe(0);
    const board = await request(app.getHttpServer())
      .get('/v1/leaderboard?scope=allTime')
      .expect(200);
    const [{ count }] = await app
      .get(DataSource)
      .query("SELECT COUNT(*)::int AS count FROM users WHERE status='active'");
    expect(board.body.totalPlayers).toBe(count);
  });
  it('retains older sessions when the next snapshot contains only recent ones', async () => {
    const next = payload();
    next.generatedAt = '2026-01-03T12:00:00Z';
    next.progress.recentSessions[0].id = 'second-local-session';
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .send(next)
      .expect(200);
    const r = await request(app.getHttpServer())
      .get('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(
      r.body.progress.recentSessions.map((s: { id: string }) => s.id),
    ).toEqual(
      expect.arrayContaining(['local-session', 'second-local-session']),
    );
  });
  it('preserves coaching metadata through exercise CRUD', async () => {
    const body = {
      name: 'Adaptive',
      description: '',
      steps: [],
      durationMinutes: 1,
      muscleGroups: ['chest'],
      difficultyLevel: 'advanced',
      regressionId: 'easier',
      progressionId: 'harder',
      contraindications: ['wrists'],
    };
    const r = await request(app.getHttpServer())
      .post('/v1/exercises')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(201);
    expect(r.body).toMatchObject(body);
    const updated = await request(app.getHttpServer())
      .patch(`/v1/exercises/${r.body.id}`)
      .auth(token, { type: 'bearer' })
      .send({ difficultyLevel: 'beginner', contraindications: [] })
      .expect(200);
    expect(updated.body).toMatchObject({
      difficultyLevel: 'beginner',
      contraindications: [],
    });
  });
  it('rejects a different account and unauthenticated requests', async () => {
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .send(payload())
      .expect(401);
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .auth(secondToken, { type: 'bearer' })
      .send(payload())
      .expect(403);
    const read = await request(app.getHttpServer())
      .get('/v1/sync/workout-data')
      .auth(secondToken, { type: 'bearer' })
      .expect(200);
    expect(read.body).toEqual({});
  });
  it('exposes mobile state to admins only', async () => {
    const path = `/v1/admin/users/${account.id}/workout-data`;
    await request(app.getHttpServer())
      .get(path)
      .auth(token, { type: 'bearer' })
      .expect(403);
    const me = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .auth(secondToken, { type: 'bearer' })
      .expect(200);
    await app
      .get(DataSource)
      .query("UPDATE users SET role='admin' WHERE id=$1", [me.body.account.id]);
    const r = await request(app.getHttpServer())
      .get(path)
      .auth(secondToken, { type: 'bearer' })
      .expect(200);
    expect(r.body.profile.themeMode).toBe('dark');
    expect(r.body.plans[0].label).toBe('Chest day');
  });
  it('syncs three dated plans without requiring a premium entitlement', async () => {
    const extra = payload();
    extra.generatedAt = '2026-01-04T12:00:00Z';
    extra.plans = [0, 1, 2].map((n) => ({
      ...extra.plans[0],
      id: `extra-${n}`,
      dateKey: `2026-01-0${n + 2}`,
    }));
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .send(extra)
      .expect(200);
    const result = await request(app.getHttpServer())
      .get('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(result.body.plans).toEqual(extra.plans);
  });
  it('adds recovery reps after a session was already synced without changing earned points', async () => {
    const next = payload();
    next.generatedAt = '2026-01-05T12:00:00Z';
    const upload = {
      ...next,
      progress: {
        ...next.progress,
        recentSessions: next.progress.recentSessions.map((s) => ({
          ...s,
          quantity: 24,
        })),
        recoveryCheckIns: next.progress.recoveryCheckIns.map((r) => ({
          ...r,
          quantity: 24,
        })),
      },
    };
    const stats = () =>
      request(app.getHttpServer())
        .get('/v1/sessions/stats')
        .auth(token, { type: 'bearer' })
        .expect(200);
    const before = await stats();
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .send(upload)
      .expect(200);
    const read = await request(app.getHttpServer())
      .get('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(
      read.body.progress.recentSessions.find(
        (s: { id: string }) => s.id === 'local-session',
      ).quantity,
    ).toBe(24);
    expect(read.body.progress.recoveryCheckIns[0].quantity).toBe(24);
    const logs = await request(app.getHttpServer())
      .get('/v1/sessions')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(
      logs.body.some((s: { quantity?: number }) => s.quantity === 24),
    ).toBe(true);
    expect((await stats()).body.totalScore).toBe(before.body.totalScore);
  });
  it('rejects stale snapshots and invalid nested data without losing saved plans', async () => {
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .send({ ...payload(), generatedAt: '2026-01-01T00:00:00Z', plans: [] })
      .expect(409);
    const bad = payload();
    bad.plans[0].exercises[0].sets = -1;
    await request(app.getHttpServer())
      .post('/v1/sync/workout-data')
      .auth(token, { type: 'bearer' })
      .send(bad)
      .expect(400);
  });
});
