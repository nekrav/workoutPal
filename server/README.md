# WorkoutPal API & Admin Panel

A production-grade **NestJS + PostgreSQL** backend for the WorkoutPal mobile app.
It provides the accounts API the app already speaks, full per-user sync for the
app's data (exercises, workouts, sessions, reminders), a server-authoritative
leaderboard, and a server-rendered **admin panel** for managing users and the
exercise library.

The data model mirrors the mobile app's models exactly (see
[`../src/models`](../src/models)), so the JSON this API speaks is drop-in
compatible with what the app reads and writes.

---

## Contents

- [Architecture](#architecture)
- [Data model](#data-model--mobile-parity)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Admin panel](#admin-panel)
- [Connecting the mobile app](#connecting-the-mobile-app)
- [Database & migrations](#database--migrations)
- [Testing](#testing)
- [Project structure](#project-structure)

---

## Architecture

| Concern            | Choice                                              |
| ------------------ | --------------------------------------------------- |
| Framework          | NestJS 10 (`@nestjs/platform-express`)              |
| Database           | PostgreSQL 16 via TypeORM 0.3                        |
| Auth (mobile)      | JWT bearer tokens (`@nestjs/jwt` + Passport)        |
| Auth (admin panel) | JWT in an httpOnly `admin_session` cookie           |
| Passwords          | bcrypt (`bcryptjs`), 12 rounds                       |
| Validation         | `class-validator` / `class-transformer` DTOs        |
| Admin UI           | Server-rendered Handlebars (`hbs`), zero JS build   |
| Docs               | OpenAPI / Swagger at `/docs`                         |
| Hardening          | Helmet, CORS allow-list, per-route rate limiting    |

Every route is either:

- **Mobile API** under `/v1/*` — JSON, bearer-token auth.
- **Admin API** under `/v1/admin/*` — JSON, bearer token with `admin` role.
- **Admin panel** under `/admin/*` — HTML, cookie session with `admin` role.

## Data model — mobile parity

Each entity mirrors a mobile model. Domain data is scoped to an owning user so
progress can sync across devices and rank on the leaderboard.

| Entity                 | Mobile model / table        | Notes                                             |
| ---------------------- | --------------------------- | ------------------------------------------------- |
| `User`                 | `Account` / `users`         | Adds `role` (user/admin) and `status`             |
| `Exercise`             | `Exercise` / `exercises`    | `ownerId = null` → shared library; else custom    |
| `Workout`              | `Workout` / `workouts`      | Owns exercises + schedule                         |
| `WorkoutExercise`      | `workout_exercises`         | Composite PK `(workout, exercise)`, order, reps…  |
| `WorkoutScheduleItem`  | `ScheduledWorkout`          | Date + time occurrences                           |
| `SessionLog`           | `SessionLog` / `session_logs` | XP + leaderboard points per session             |
| `ReminderPlan`         | `ReminderPlan` / `reminder_plans` | Interval nudges within a daily window       |

Scoring (XP, leaderboard points, streaks) is a faithful port of the app's
[`src/services/stats.ts`](../src/services/stats.ts), so a session logged
on-device and one logged through the API award identical values.

## Quick start

### With Docker (recommended)

```bash
cp .env.example .env            # then edit secrets
docker compose up -d db         # start PostgreSQL
npm install
npm run db:setup                # run migrations + seed (library, admin, demo)
npm run start:dev               # http://localhost:3000
```

Or run the whole stack (DB + API) in containers:

```bash
docker compose up --build
```

### Against an existing PostgreSQL

```bash
cp .env.example .env            # point DATABASE_* at your server
npm install
npm run db:setup
npm run start:dev
```

> **Port already in use?** If `5432` is taken (e.g. another local Postgres),
> set `DATABASE_PORT` in `.env` and in `docker-compose` it maps the host port
> automatically.

Once running:

- API base — <http://localhost:3000/v1>
- Swagger — <http://localhost:3000/docs>
- Admin panel — <http://localhost:3000/admin>
- Health — <http://localhost:3000/health>

The seed creates:

- The **100-exercise** shared bodyweight library (identical to the app's).
- An **admin** account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default
  `admin@workoutpal.com` / `changeme123`).
- A **demo** athlete (`demo@workoutpal.com` / `demopass123`) with a starter
  workout and a few sessions, so the panel and leaderboard are populated.

## Configuration

All configuration is via environment variables (validated at startup — a bad
config fails fast). See [`.env.example`](.env.example).

| Variable                   | Default                  | Description                                  |
| -------------------------- | ------------------------ | -------------------------------------------- |
| `PORT`                     | `3000`                   | HTTP port                                    |
| `CORS_ORIGINS`             | `*`                      | Comma-separated allow-list (or `*`)          |
| `DATABASE_HOST/PORT/...`   | localhost / 5432 / …     | PostgreSQL connection                        |
| `DATABASE_SYNCHRONIZE`     | `false`                  | Auto-create schema (dev only; prefer migrations) |
| `JWT_SECRET`               | — (**required**, ≥16ch)  | Signing secret for all tokens                |
| `JWT_EXPIRES_IN`           | `30d`                    | Mobile access-token lifetime                 |
| `ADMIN_SESSION_EXPIRES_IN` | `8h`                     | Admin panel cookie lifetime                  |
| `ADMIN_EMAIL/PASSWORD`     | admin@workoutpal.com / … | Bootstrap admin (created by seed)            |

## API reference

Full, interactive docs live at **`/docs`**. Summary:

### Auth (the exact contract the app's `authApi.ts` speaks)

| Method | Path              | Auth   | Body / result                              |
| ------ | ----------------- | ------ | ------------------------------------------ |
| POST   | `/v1/auth/signup` | —      | `{email,password,displayName}` → `{account,token}` |
| POST   | `/v1/auth/login`  | —      | `{email,password}` → `{account,token}`     |
| GET    | `/v1/auth/me`     | Bearer | → `{account}`                              |

Errors match the client's expectations: `409` email taken, `401` bad
credentials / expired session, `400` validation.

### Sync (per-user, bearer auth)

| Resource   | Endpoints                                                                      |
| ---------- | ------------------------------------------------------------------------------ |
| Exercises  | `GET/POST /v1/exercises`, `GET/PATCH/DELETE /v1/exercises/:id`                  |
| Workouts   | `GET/POST /v1/workouts`, `GET/PATCH/DELETE /v1/workouts/:id`                    |
| Sessions   | `POST /v1/sessions`, `GET /v1/sessions`, `/v1/sessions/activity`, `/v1/sessions/stats` |
| Reminders  | `GET/POST /v1/reminders`, `PATCH/DELETE /v1/reminders/:id`, `PATCH /v1/reminders/:id/enabled` |

### Leaderboard

| Method | Path                              | Auth     | Result             |
| ------ | --------------------------------- | -------- | ------------------ |
| GET    | `/v1/leaderboard?scope=week\|allTime` | optional | `Leaderboard` shape |

### Admin API (bearer + `admin` role)

| Resource  | Endpoints                                                                             |
| --------- | ------------------------------------------------------------------------------------- |
| Users     | `GET /v1/admin/users`, `GET /v1/admin/users/:id`, `PATCH …/role`, `PATCH …/status`, `POST …/reset-password`, `DELETE …/:id` |
| Exercises | `GET/POST /v1/admin/exercises`, `GET/PATCH/DELETE /v1/admin/exercises/:id`             |

## Admin panel

Visit `/admin`, sign in with an admin account, and you get:

- **Dashboard** — counts, totals, newest users, recent sessions.
- **Users** — search, paginate, inspect a user's workouts/sessions/reminders,
  change role, suspend/reactivate, reset password, delete.
- **Exercises** — browse/search the library, create/edit/delete global exercises.
- **Leaderboard** — weekly / all-time preview.

Safety rails prevent an admin from demoting, suspending or deleting themselves.
Suspending a user immediately blocks their login and invalidates their sessions.

## Connecting the mobile app

The app currently runs against a local mock (`USE_MOCK_BACKEND = true` in
[`src/services/api/authApi.ts`](../src/services/api/authApi.ts)). To use this
backend instead:

1. Start the API (above).
2. In `authApi.ts`, set `USE_MOCK_BACKEND = false` and point `AUTH_BASE_URL` at
   your server (e.g. `http://localhost:3000` for the simulator, or your LAN IP
   for a device).

The signup/login/me and leaderboard request/response shapes already match, so no
other app changes are required. The sync endpoints (`/v1/exercises`,
`/v1/workouts`, `/v1/sessions`, `/v1/reminders`) are ready when you wire the app
up to sync its local SQLite data to the server.

## Database & migrations

Schema is managed by TypeORM migrations (never `synchronize` in production).

```bash
npm run migration:generate -- src/database/migrations/SomeChange  # after editing entities
npm run migration:run        # apply
npm run migration:revert     # roll back the last one
npm run seed                 # idempotent: library + admin + demo
npm run db:setup             # migrate + seed
```

For a fast local loop you can set `DATABASE_SYNCHRONIZE=true` to skip migrations.

## Testing

```bash
npm test          # unit tests (pure logic: scoring, ranking, hashing)
npm run test:e2e  # end-to-end against a running Postgres (needs db:setup)
```

## Project structure

```
server/
├── src/
│   ├── main.ts                 # bootstrap: Helmet, CORS, Handlebars, Swagger
│   ├── app.module.ts           # root wiring (global pipe/filter/guard)
│   ├── config/                 # env validation + typed config
│   ├── database/               # TypeORM datasource, migrations, seeds
│   ├── entities/               # TypeORM entities (mobile-parity data model)
│   ├── common/                 # guards, decorators, filter, pipe, utils
│   ├── auth/                   # signup/login/me, JWT strategy, passwords
│   ├── users/                  # user persistence + admin ops
│   ├── exercises/ workouts/ sessions/ reminders/   # per-user sync modules
│   ├── leaderboard/            # ranking (roster + real users)
│   ├── admin/                  # admin JSON API + server-rendered panel
│   ├── health/                 # health check
│   └── views/                  # Handlebars templates for the admin panel
└── test/                       # e2e specs
```
