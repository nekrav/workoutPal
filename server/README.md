# RepBreak API & Admin Panel

A production-grade **NestJS + PostgreSQL** backend for the RepBreak mobile app.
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
  `admin@repbreak.com` / `changeme123`).
- A **demo** athlete (`demo@repbreak.com` / `demopass123`) with a starter
  workout and a few sessions, so the panel and leaderboard are populated.

## Configuration

Purchase verification uses platform-specific identifiers. Apple receipts must
contain Product ID `repbreakliftime` (intentional spelling). The separate App
Store Connect reference name is `com.sarken.repbreak.lifetime` and is not sent
in receipts. Google Play continues to use
`com.milleniumgroup.repbreak.premium.lifetime`. `APPLE_BUNDLE_ID` remains an
independent receipt check and must match the signed app; product identifiers do
not configure or replace it.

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
| `ADMIN_EMAIL/PASSWORD`     | admin@repbreak.com / … | Bootstrap admin (created by seed)            |
| `PUBLIC_URL`               | `http://localhost:PORT` + base path | Absolute URL used in emailed links  |
| `SMTP_URL`                 | —                        | `smtp://user:pass@host:587` connection URL — the multiAgentTrader API's variable; setting it turns delivery on |
| `SMTP_FROM`                | —                        | From header (the trader API's name for it)    |
| `MAIL_TRANSPORT`           | `smtp` if `SMTP_URL` set, else `log` | `log` (write emails to the log) or `smtp` |
| `MAIL_FROM`                | `RepBreak <no-reply@shared-flow.com>` | From header; overrides `SMTP_FROM`; must be a mailbox the SMTP account may send as |
| `MAIL_REPLY_TO`            | —                        | Optional Reply-To header                      |
| `SMTP_HOST/PORT/SECURE`    | — / `587` / `false`      | Discrete alternative to `SMTP_URL`; host **required** with `smtp` and no URL |
| `SMTP_USER/PASSWORD`       | —                        | SMTP credentials for that form (empty = no auth) |
| `EMAIL_VERIFICATION_TTL_HOURS` | `24`                 | Verification link lifetime                    |
| `EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS` | `60`   | Minimum gap between resends                   |

### Email verification

Sign-up never blocks on email. `POST /v1/auth/signup` creates the account,
returns a session and sends a verification link best-effort; if the mailer is
down the account still exists and the user can resend from the app. The only
feature gated on a verified address is the **leaderboard**: unverified
accounts are excluded from `GET /v1/leaderboard` and get `currentUserEntry:
null`, which the app renders as "verify your email to compete". Admins can mark
an address verified from the user page when a player cannot receive the link.

Accounts that existed before this feature are grandfathered in as verified by
the migration (they never had a link to click).

Delivery is configured with the **same two variables the multiAgentTrader API
uses** (`apps/api/src/auth/auth.service.ts` in that repo): `SMTP_URL`, a
nodemailer connection URL such as `smtp://user:password@smtp.office365.com:587`
(`smtps://` for implicit TLS), and `SMTP_FROM`. Both APIs run on the same EC2
host and the trader's `~/multiagenttrader-port/.env` already holds a working
`SMTP_URL` that sends as `no-reply@shared-flow.com` through Microsoft 365
(`shared-flow.com`: MX on `protection.outlook.com`, SPF
`include:secureserver.net -all`, DMARC `p=quarantine`, GoDaddy). RepBreak
therefore defaults its From to `RepBreak <no-reply@shared-flow.com>`;
`repbreak.com` has no mail service at all. To reuse the trader's sender, copy
the one line without printing it, then rebuild and check `/health`:

```sh
# on the EC2 host (ubuntu@3.147.117.136)
grep -q '^SMTP_URL=' /opt/repbreak-demo/.env \
  || grep '^SMTP_URL=' ~/multiagenttrader-port/.env >> /opt/repbreak-demo/.env
cd /opt/repbreak-demo
docker compose -p repbreak-demo -f deploy/compose.ec2.yml --env-file .env up -d --build --wait --wait-timeout 180
curl -s https://siteclinch.com/demos/repbreak/health      # expect "mail":"smtp"
docker compose -p repbreak-demo logs api | grep 'SMTP ready'  # host, user, From — never the password
```

Rules of precedence, all checked at startup:

- `SMTP_URL` set → deliver; nothing set → `log`. `MAIL_TRANSPORT` overrides
  either way (`log` silences a configured URL without removing it).
- From = `MAIL_FROM`, else `SMTP_FROM`, else `RepBreak <no-reply@shared-flow.com>`.
  It must be a mailbox the SMTP account may send as (Microsoft 365 rejects
  anything else with `SendAsDenied`), on a domain whose SPF/DKIM authorise that
  provider — otherwise recipients' DMARC policy quarantines the mail.
- The discrete `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/`SMTP_USER`/`SMTP_PASSWORD`
  form still works with `MAIL_TRANSPORT=smtp` when there is no `SMTP_URL`.

With the `log` transport every email is written to the server log, link
included — read it from `docker compose logs api`.

## API reference

Full, interactive docs live at **`/docs`**. Summary:

### Auth (the exact contract the app's `authApi.ts` speaks)

| Method | Path              | Auth   | Body / result                              |
| ------ | ----------------- | ------ | ------------------------------------------ |
| POST   | `/v1/auth/signup` | —      | `{email,password,displayName}` → `{account,token}` |
| POST   | `/v1/auth/login`  | —      | `{email,password}` → `{account,token}`     |
| GET    | `/v1/auth/me`     | Bearer | → `{account}` (includes `emailVerified`)   |
| POST   | `/v1/auth/resend-verification` | Bearer | → `{sent,email}`; 409 verified, 429 cooldown, 503 mailer down |
| POST   | `/v1/auth/verify-email` | — | `{token}` → `{account}`; 400 invalid, 410 expired |
| GET    | `/v1/auth/verify-email?token=` | — | Link target from the email; renders an HTML result page |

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
