# Mobile sync contract and rollout

## Current API

Authenticated `POST /v1/sync/workout-data` accepts the mobile schemaVersion 1 payload. Successful replies are `{status: "synced", syncedAt: "<server ISO timestamp>"}`. `GET` at the same URL retrieves the account's saved snapshot (empty response when none exists). `GET /v1/admin/users/:id/workout-data` requires an active administrator. The admin user's detail page shows the mobile snapshot separately from legacy workout/reminder CRUD records.

Payload fields:
- `account`: id/email/displayName. JWT identity is authoritative; a different account ID is rejected. This field never updates account roles or account identity.
- `profile`: dailyGoal, onboardingAssessment, optional themeMode and weeklyMuscleFocus (`[{weekStart, muscleGroups}]`).
- `progress`: dayActivity, recentSessions, exerciseMastery, recoveryCheckIns.
- `plans`: daily plans, including recurrence, sound, exercise order/duration/sets and enabled state.
- Optional `reminders`: legacy single/random or ordered/selected exercise lists.
- Optional `exercises`: mobile catalogue including custom exercises and coaching metadata.

Nested objects are validated at runtime with bounded arrays/strings, calendar/date checks and allowlisted fields. Oversized HTTP bodies are rejected (5 MB); incoming session/recovery arrays are limited to 10,000 records. Rejected uploads remain pending on the phone, never marked synced or silently truncated.

## Persistence and concurrency

`mobile_sync_snapshots` stores versioned mobile state as validated JSONB, scoped by a foreign key to its owner. This avoids flattening daily plans into the older, incompatible Workout/Schedule model. Plans/reminders/catalogue are whole-list snapshots: sending `[]` explicitly clears that list; omission of newly optional fields preserves an older saved value. Daily plans do not require a premium entitlement.

Uploads are serialized with a per-owner PostgreSQL transaction advisory lock. Older generatedAt timestamps (and different payloads with equal timestamps) return 409. Identical retries return success. Client timestamps are monotonic within the app process. This is snapshot conflict detection, **not automatic multi-device conflict merging**; on conflict, retrieve the server snapshot and explicitly resolve it rather than changing timestamps and overwriting it.

Session history is append-only, deduplicated by authenticated owner + mobile session ID, and inserted into `session_logs` atomically with the snapshot. A later partial session list does not erase previous history. Recovery/mastery histories retain records omitted by older or limited snapshots. Changes to a previously accepted session ID do not rewrite its earned points.

The server ignores submitted XP/score/day totals for ranking. Completed, nonzero sessions receive deterministic base XP and duration-based points; stopped sessions receive no XP/points. Session timing must be plausible. GET returns server-derived daily activity and canonical scores for synced sessions. Local ad/random XP bonuses are not promoted to server rewards without server-side proof. Offline self-reported activity is not a proof-of-exercise anti-cheat system.

The leaderboard now uses database users only, with no hard-coded competitors. Demo seeding is opt-in (`SEED_DEMO_DATA=true`) outside production. Existing demo accounts and historical client-supplied scores are **not destructively rewritten** by this upgrade; audit/clean those separately if this server already contains production data.

## Mobile integration

The app uploads all locally stored sessions/recovery check-ins rather than the Home screen's recent-20 slice. Uploads include reminder lists, exercise catalogue, appearance and weekly muscle focuses. Reminder/catalogue/appearance changes trigger sync for signed-in users; weekly-focus changes explicitly request it. Native notifications, video editing/sharing, and their permissions remain on-device.

Uploads are serialized, saved to an account-scoped outbox before transport, and only cleared after a valid server acknowledgment. Failed uploads remain queued. The server rejects token/account mismatches. The new GET endpoint provides retrieval, but **automatic cross-device restore and conflict-resolution UI are not implemented**; this upgrade does not overwrite local SQLite data on login.

Mobile Release targets the deployed `https://siteclinch.com/demos/repbreak` API; debug builds use the existing mock backend. The pre-existing local offline-admin path and SQLite token storage are separate mobile-auth concerns, not server authorization.

## Deployment

1. Back up PostgreSQL and confirm the target environment. Do not use `DATABASE_SYNCHRONIZE` in production.
2. Build with the repository's npm lockfile: `npm ci && npm run build` (Node 20 or compatible).
3. Apply migrations: `npm run migration:run` in a source/dev-dependencies deployment. Container startup uses `dist/database/seeds/run-seed.js`, which runs migrations before seeding; it now fails closed if either fails.
4. Deploy server before shipping the updated mobile binary.
5. Check `/health`, sign in with a test account, POST a snapshot, GET it back, and check the admin detail view.

New migrations:
- `1783800000000-MobileSync`: account-owned snapshot storage with cascading account deletion.
- `1783800001000-OrderedReminders`: nullable ordered exercise ID list; existing reminder modes remain unchanged.
- `1783800002000-ExerciseCoaching`: optional difficulty/progression/contraindication metadata.
- `1783800003000-SessionQuantity`: optional reps completed (0–1,000,000) on server session logs. Mobile stores quantity with its recovery check-in and joins it into session-history reads. Sync permits later quantity updates while keeping earned XP/points and session timing immutable. Apply this migration before deploying quantity-aware sync.

Rollback drops new fields/tables and their data. Restore the database backup for a lossless rollback. No production migration/deployment is performed by local tests.

## Tests

Unit: `npm test -- --runInBand`; build: `npm run build`; lint: `npx eslint 'src/**/*.ts' 'test/**/*.ts'` (no auto-fix).

`test/sync.e2e-spec.ts` requires an isolated PostgreSQL database named `repbreak_sync_test` on port `55439` and refuses another name/port. Set all DATABASE_* values explicitly, use a test-only JWT secret, migrate and seed this isolated database, then run `npm run test:e2e`. It tests authenticated round trips, immutable session dedupe/history, stale payloads, ownership, admin access, free-plan enforcement, ordered reminder visibility, exercise metadata and server scoring.
