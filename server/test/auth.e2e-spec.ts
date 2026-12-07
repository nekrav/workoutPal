import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { configureViews } from '../src/common/views';
import {
  AdminSeedConfig,
  AppConfig,
  MailConfig,
} from '../src/config/configuration';
import { MailService } from '../src/mail/mail.service';

/**
 * End-to-end coverage of the mobile-facing contract against a real database.
 * Requires a running Postgres with the schema migrated (see README /
 * `npm run db:setup`). Uses a unique email per run so it is safely repeatable.
 *
 * Email goes through the `log` transport (the default outside production), so
 * the verification links are read back from `MailService.recentMessages()`
 * exactly as a developer would read them from the server log.
 */
describe('RepBreak API (e2e)', () => {
  let app: INestApplication;
  let http: request.Agent;
  let mail: MailService;
  let db: DataSource;
  let config: ConfigService;

  const run = Date.now();
  const email = `e2e_${run}@example.com`;
  const displayName = `E2E Athlete ${run}`;
  const password = 'strongpassword';
  let token: string;

  /** The latest verification link we "emailed" to an address. */
  const lastLinkFor = (to: string): { url: string; token: string } => {
    const sent = [...mail.recentMessages()]
      .reverse()
      .find((message) => message.to === to);
    expect(sent).toBeDefined();
    const match = sent!.text.match(
      /(https?:\/\/\S+\/v1\/auth\/verify-email\?token=([A-Za-z0-9_%-]+))/,
    );
    expect(match).not.toBeNull();
    return { url: match![1], token: decodeURIComponent(match![2]) };
  };

  /** Everything after the origin, which is what supertest needs. */
  const pathOf = (url: string): string => url.replace(/^https?:\/\/[^/]+/, '');

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureViews(app as NestExpressApplication);
    await app.init();
    http = request(app.getHttpServer());
    mail = app.get(MailService);
    db = app.get(DataSource);
    config = app.get(ConfigService);
  });

  afterAll(async () => {
    // Keep the shared dev database tidy: remove the accounts this run created
    // (while the connection is still open), then shut the app down.
    if (db?.isInitialized) {
      await db.query(`DELETE FROM users WHERE email LIKE $1`, [
        `e2e_${run}%@example.com`,
      ]);
    }
    await app?.close();
  });

  describe('auth', () => {
    it('signs up and returns { account, token } with an unverified email', async () => {
      const res = await http
        .post('/v1/auth/signup')
        .send({ email, password, displayName: `  ${displayName}  ` })
        .expect(201);

      expect(res.body.account).toMatchObject({
        email,
        displayName, // trimmed
        emailVerified: false,
      });
      expect(typeof res.body.token).toBe('string');
      token = res.body.token;
    });

    it('sent exactly one verification email from the configured From address', async () => {
      const messages = mail.recentMessages().filter((m) => m.to === email);
      expect(messages).toHaveLength(1);
      expect(messages[0].subject).toBe('Confirm your RepBreak email');
      expect(messages[0].from).toBe(config.get<MailConfig>('mail')!.from);
      expect(messages[0].text).toContain('/v1/auth/verify-email?token=');
      expect(messages[0].html).toContain('/v1/auth/verify-email?token=');
    });

    it('rejects a duplicate email with 409', async () => {
      await http
        .post('/v1/auth/signup')
        .send({ email, password, displayName: 'Dupe' })
        .expect(409);
    });

    const whenVerificationDisabled =
      process.env.EMAIL_VERIFICATION_REQUIRED === 'false' ? it : it.skip;

    whenVerificationDisabled('creates a leaderboard-eligible account without sending mail when verification is disabled', async () => {
      const newEmail = `e2e_${run}_noverify@example.com`;
      const res = await http
        .post('/v1/auth/signup')
        .send({ email: newEmail, password, displayName: 'No Verification' })
        .expect(201);
      expect(res.body.account.emailVerified).toBe(true);
      expect(mail.recentMessages().some((m) => m.to === newEmail)).toBe(false);
    });

    it('rejects a short password with 400', async () => {
      await http
        .post('/v1/auth/signup')
        .send({
          email: `x_${run}@y.com`,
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
      expect(res.body.account.emailVerified).toBe(false);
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
      expect(res.body.account.emailVerified).toBe(false);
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

    it('creates three custom workouts without a premium entitlement', async () => {
      const names = [
        'First custom plan',
        'Second custom plan',
        'Third custom plan',
      ];
      for (const name of names) {
        await http
          .post('/v1/workouts')
          .set('Authorization', `Bearer ${token}`)
          .send({
            name,
            description: '',
            durationMinutes: 5,
            exercises: [
              { exerciseId: 'exercise_bodyweight_push_up', order: 1 },
            ],
            schedule: [],
          })
          .expect(201);
      }
      const result = await http
        .get('/v1/workouts')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(
        result.body.map((workout: { name: string }) => workout.name),
      ).toEqual(expect.arrayContaining(names));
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

    it('logs a session and computes XP/points even while unverified', async () => {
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

  describe('email verification', () => {
    it('keeps an unverified account off the leaderboard (no current-user row)', async () => {
      const res = await http
        .get('/v1/leaderboard?scope=allTime')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(res.body.currentUserEntry).toBeNull();
      expect(
        res.body.entries.some((e: { name: string }) => e.name === displayName),
      ).toBe(false);
    });

    it('refuses a resend during the cooldown that started at sign-up (429)', async () => {
      await http
        .post('/v1/auth/resend-verification')
        .set('Authorization', `Bearer ${token}`)
        .expect(429);
    });

    it('requires a session to resend (401)', async () => {
      await http.post('/v1/auth/resend-verification').expect(401);
    });

    it('renders the "not valid" page with 400 for a bogus or missing token', async () => {
      const bogus = await http
        .get('/v1/auth/verify-email?token=definitely-not-a-real-token')
        .expect(400);
      expect(bogus.headers['content-type']).toMatch(/text\/html/);
      expect(bogus.headers['cache-control']).toBe('no-store');
      expect(bogus.text).toContain('This link is not valid');

      await http.get('/v1/auth/verify-email').expect(400);
      await http
        .post('/v1/auth/verify-email')
        .send({ token: 'definitely-not-a-real-token' })
        .expect(400);
    });

    it('verifies the account when the emailed link is opened', async () => {
      const link = lastLinkFor(email);
      expect(link.url.startsWith(config.get<AppConfig>('app')!.publicUrl)).toBe(
        true,
      );

      const page = await http.get(pathOf(link.url)).expect(200);
      expect(page.headers['content-type']).toMatch(/text\/html/);
      expect(page.text).toContain('Email verified');
      expect(page.text).toContain(`Thanks, ${displayName}.`);

      const me = await http
        .get('/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(me.body.account.emailVerified).toBe(true);
    });

    it('does not let the same link be replayed (400)', async () => {
      const link = lastLinkFor(email);
      await http.get(pathOf(link.url)).expect(400);
    });

    it('refuses to resend once verified (409)', async () => {
      await http
        .post('/v1/auth/resend-verification')
        .set('Authorization', `Bearer ${token}`)
        .expect(409);
    });

    it('expired links get 410, and a resend issues a fresh working token (JSON path)', async () => {
      const secondEmail = `e2e_${run}_second@example.com`;
      const signup = await http
        .post('/v1/auth/signup')
        .send({ email: secondEmail, password, displayName: 'Second Athlete' })
        .expect(201);
      const secondToken = signup.body.token as string;
      const firstLink = lastLinkFor(secondEmail);

      // Age the token past its lifetime and the cooldown past its window.
      await db.query(
        `UPDATE users
           SET email_verification_expires_at = now() - interval '1 hour',
               email_verification_sent_at = now() - interval '10 minutes'
         WHERE email = $1`,
        [secondEmail],
      );

      const expired = await http.get(pathOf(firstLink.url)).expect(410);
      expect(expired.text).toContain('This link has expired');

      const resend = await http
        .post('/v1/auth/resend-verification')
        .set('Authorization', `Bearer ${secondToken}`)
        .expect(200);
      expect(resend.body).toEqual({ sent: true, email: secondEmail });

      const freshLink = lastLinkFor(secondEmail);
      expect(freshLink.token).not.toBe(firstLink.token);

      // The superseded token is dead even though it is no longer "expired".
      await http.get(pathOf(firstLink.url)).expect(400);

      const verified = await http
        .post('/v1/auth/verify-email')
        .send({ token: freshLink.token })
        .expect(200);
      expect(verified.body.account).toMatchObject({
        email: secondEmail,
        emailVerified: true,
      });

      // Burned after use on the JSON path too.
      await http
        .post('/v1/auth/verify-email')
        .send({ token: freshLink.token })
        .expect(400);
    });

    it('lets an admin mark an email verified for a player who cannot get the link', async () => {
      const admin = config.get<AdminSeedConfig>('adminSeed')!;
      const adminLogin = await http
        .post('/v1/auth/login')
        .send({ email: admin.email, password: admin.password })
        .expect(200);
      const adminToken = adminLogin.body.token as string;

      const thirdEmail = `e2e_${run}_third@example.com`;
      const signup = await http
        .post('/v1/auth/signup')
        .send({ email: thirdEmail, password, displayName: 'Third Athlete' })
        .expect(201);

      // A normal user cannot reach the admin route.
      await http
        .post(`/v1/admin/users/${signup.body.account.id}/verify-email`)
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      const marked = await http
        .post(`/v1/admin/users/${signup.body.account.id}/verify-email`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(marked.body.emailVerified).toBe(true);
      expect(typeof marked.body.emailVerifiedAt).toBe('string');

      const board = await http
        .get('/v1/leaderboard?scope=allTime')
        .set('Authorization', `Bearer ${signup.body.token}`)
        .expect(200);
      expect(board.body.currentUserEntry).toMatchObject({
        name: 'Third Athlete',
        isCurrentUser: true,
      });
    });
  });

  describe('leaderboard', () => {
    it('records a report, blocks independently of rank, and lets the user undo the block', async () => {
      const target = await http.post('/v1/auth/signup').send({
        email: `e2e_${run}_report_target@example.com`,
        password,
        displayName: 'Moderation Test Player',
      }).expect(201);
      const id: string = target.body.account.id;
      await db.query('UPDATE users SET email_verified_at = NOW() WHERE id = $1', [id]);
      const actions = `/v1/leaderboard/players/${id}`;
      await http.post(`${actions}/report`).expect(401);
      await http.post(`${actions}/report`).auth(token, { type: 'bearer' }).expect(204);
      await http.post(`${actions}/report`).auth(token, { type: 'bearer' }).expect(204);
      const reports = await db.query('SELECT reported_name FROM leaderboard_reports WHERE target_id = $1', [id]);
      expect(reports).toEqual([{ reported_name: 'Moderation Test Player' }]);
      const queue = '/v1/admin/leaderboard-reports';
      await http.get(queue).auth(token, { type: 'bearer' }).expect(403);
      const seed = config.get<AdminSeedConfig>('adminSeed')!;
      const admin = await http.post('/v1/auth/login').send({ email: seed.email, password: seed.password }).expect(200);
      const pending = await http.get(queue).auth(admin.body.token, { type: 'bearer' }).expect(200);
      const report = pending.body.find((row: { playerId: string }) => row.playerId === id);
      expect(report.reportedName).toBe('Moderation Test Player');
      await http.patch(`${queue}/${report.id}/reviewed`).auth(admin.body.token, { type: 'bearer' }).expect(204);
      const remaining = await http.get(queue).auth(admin.body.token, { type: 'bearer' }).expect(200);
      expect(remaining.body.some((row: { id: string }) => row.id === report.id)).toBe(false);
      const board = () => http.get('/v1/leaderboard?scope=allTime').auth(token, { type: 'bearer' }).expect(200);
      const before = (await board()).body;
      expect(before.entries).toEqual(expect.arrayContaining([expect.objectContaining({ playerId: id })]));
      await http.put(`${actions}/block`).auth(token, { type: 'bearer' }).expect(204);
      const after = (await board()).body;
      expect(after.entries.some((entry: { playerId?: string }) => entry.playerId === id)).toBe(false);
      expect(after.totalPlayers).toBe(before.totalPlayers);
      await http.delete(`${actions}/block`).auth(token, { type: 'bearer' }).expect(204);
      expect((await board()).body.entries).toEqual(before.entries);
    });
    it('is viewable anonymously with no current-user row', async () => {
      const res = await http.get('/v1/leaderboard?scope=week').expect(200);
      expect(res.body.scope).toBe('week');
      expect(res.body.currentUserEntry).toBeNull();
      expect(res.body.totalPlayers).toBeGreaterThan(0);
    });

    it('flags the (now verified) caller when signed in', async () => {
      const res = await http
        .get('/v1/leaderboard?scope=allTime')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(res.body.currentUserEntry).not.toBeNull();
      expect(res.body.currentUserEntry.isCurrentUser).toBe(true);
      expect(res.body.currentUserEntry.name).toBe(displayName);
      expect(res.body.currentUserEntry.score).toBeGreaterThanOrEqual(60);
    });
  });

  describe('health', () => {
    it('reports the database and the active mail transport', async () => {
      const res = await http.get('/health').expect(200);
      expect(res.body).toMatchObject({
        status: 'ok',
        database: 'up',
        mail: 'log',
      });
    });
  });
});
