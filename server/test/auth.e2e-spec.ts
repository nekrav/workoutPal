import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';

/**
 * End-to-end coverage of the mobile-facing contract against a real database.
 * Requires a running Postgres with the schema migrated (see README /
 * `npm run db:setup`). Uses a unique email per run so it is safely repeatable.
 */
describe('WorkoutPal API (e2e)', () => {
  let app: INestApplication;
  let http: request.Agent;

  const email = `e2e_${Date.now()}@example.com`;
  const password = 'strongpassword';
  let token: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('auth', () => {
    it('signs up and returns { account, token }', async () => {
      const res = await http
        .post('/v1/auth/signup')
        .send({ email, password, displayName: '  E2E Athlete  ' })
        .expect(201);

      expect(res.body.account).toMatchObject({
        email,
        displayName: 'E2E Athlete', // trimmed
      });
      expect(typeof res.body.token).toBe('string');
      token = res.body.token;
    });

    it('rejects a duplicate email with 409', async () => {
      await http
        .post('/v1/auth/signup')
        .send({ email, password, displayName: 'Dupe' })
        .expect(409);
    });

    it('rejects a short password with 400', async () => {
      await http
        .post('/v1/auth/signup')
        .send({
          email: `x_${Date.now()}@y.com`,
          password: 'short',
          displayName: 'Ab',
        })
        .expect(400);
    });

    it('logs in with correct credentials', async () => {
      const res = await http
        .post('/v1/auth/login')
        .send({ email, password })
        .expect(200);
      expect(res.body.token).toBeTruthy();
    });

    it('rejects wrong credentials with 401', async () => {
      await http
        .post('/v1/auth/login')
        .send({ email, password: 'wrongpassword' })
        .expect(401);
    });

    it('returns the profile from /me with a bearer token', async () => {
      const res = await http
        .get('/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(res.body.account.email).toBe(email);
    });

    it('rejects /me without a token (401)', async () => {
      await http.get('/v1/auth/me').expect(401);
    });
  });

  describe('domain sync', () => {
    it('lists the seeded exercise library', async () => {
      const res = await http
        .get('/v1/exercises')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(100);
      expect(res.body[0]).toHaveProperty('muscleGroups');
    });

    it('creates a workout referencing seeded exercises', async () => {
      const res = await http
        .post('/v1/workouts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'E2E Workout',
          description: 'from test',
          durationMinutes: 15,
          exercises: [
            {
              exerciseId: 'exercise_bodyweight_push_up',
              order: 1,
              sets: 3,
              reps: 10,
            },
          ],
          schedule: [{ scheduledDate: '2026-07-10', scheduledTime: '08:00' }],
        })
        .expect(201);

      expect(res.body.exercises[0].exercise.name).toBe('Push-Up');
      expect(res.body.scheduledDates).toEqual(['2026-07-10']);
    });

    it('rejects a workout with an unknown exercise (400)', async () => {
      await http
        .post('/v1/workouts')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Bad',
          description: '',
          durationMinutes: 5,
          exercises: [{ exerciseId: 'does-not-exist', order: 1 }],
          schedule: [],
        })
        .expect(400);
    });

    it('logs a session and computes XP/points', async () => {
      const res = await http
        .post('/v1/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          exerciseId: 'exercise_bodyweight_push_up',
          exerciseName: 'Push-Up',
          plannedSeconds: 360,
          actualSeconds: 360,
          status: 'completed',
          startedAt: '2026-07-09T08:00:00.000Z',
          completedAt: '2026-07-09T08:06:00.000Z',
          logDate: '2026-07-09',
        })
        .expect(201);

      expect(res.body.score).toBe(60); // 6 min * 10
      expect(res.body.xp).toBeGreaterThanOrEqual(22);
    });
  });

  describe('leaderboard', () => {
    it('is viewable anonymously with no current-user row', async () => {
      const res = await http.get('/v1/leaderboard?scope=week').expect(200);
      expect(res.body.scope).toBe('week');
      expect(res.body.currentUserEntry).toBeNull();
      expect(res.body.totalPlayers).toBeGreaterThan(0);
    });

    it('flags the caller when signed in', async () => {
      const res = await http
        .get('/v1/leaderboard?scope=allTime')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(res.body.currentUserEntry).not.toBeNull();
      expect(res.body.currentUserEntry.isCurrentUser).toBe(true);
    });
  });
});
