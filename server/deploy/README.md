# RepBreak SiteClinch demo deployment

Public API base: `https://siteclinch.com/demos/repbreak`
- Health: `/demos/repbreak/health`
- API endpoints: `/demos/repbreak/v1/*`
- Swagger: `/demos/repbreak/docs/`
- Admin: `/demos/repbreak/admin`

## Isolation and routing

The existing SiteClinch EC2 is `ubuntu@3.147.117.136`. RepBreak lives in `/opt/repbreak-demo`, separate from `/opt/siteclinch`. Compose project `repbreak-demo` runs its own PostgreSQL 16 database and API. Only `127.0.0.1:3540` is published; PostgreSQL has no host port. The named volume is `repbreak-demo_repbreak_data`.

The SiteClinch HTTPS server includes `/etc/nginx/snippets/repbreak-demo.conf`. The snippet strips the URL prefix before proxying, scopes the admin cookie to the demo path, and rewrites root-relative admin HTML links/form actions and redirects. JSON is not rewritten. Swagger advertises the public prefix using `PUBLIC_BASE_PATH`. Do not overwrite SiteClinch's existing server block or remove this include in later SiteClinch deployments.

`install-route.py` preserves a timestamped copy of the original site configuration, validates with `nginx -t`, reloads, and restores the prior files on failure. There are no new public security-group ports or TLS certificates: the demo uses existing HTTPS/443.

## Secrets

`prepare-host.py` generates secrets only when `/opt/repbreak-demo/.env` does not exist. It never overwrites existing DB/JWT/admin secrets. The env and `/opt/repbreak-demo/demo-accounts.txt` are mode 0600; never commit or print their contents. Admin credentials remain in the server env. The demo account attachment contains only non-admin test credentials.

`.dockerignore` excludes env files, demo credentials, uploaded source archives and deployment utilities from Docker build context. The final image contains compiled app code, production dependencies and package.json only.

## Rebuild / restart on EC2

After safely copying updated server source without overwriting `.env`:

```sh
cd /opt/repbreak-demo
docker compose -p repbreak-demo -f deploy/compose.ec2.yml --env-file .env up -d --build --wait --wait-timeout 180
```

Startup runs migrations and the reference/admin seed, then starts the API; failure aborts startup. Back up the database before future schema changes. Do not use `down -v`.

To reseed the explicitly requested fake leaderboard data:

```sh
docker compose -p repbreak-demo -f deploy/compose.ec2.yml --env-file .env exec -T api node dist/database/seeds/seed-demo-deployment.js
```

The script refuses anything other than `DEMO_DEPLOYMENT=true` with `DATABASE_NAME=repbreak_demo`. It creates four standard users labeled `DEMO · Maya/Liam/Sofia/Noah`, with deterministic namespaced session IDs. Rerunning refreshes only these demo records to current dates and is not an automation schedule. Admin also appears as a zero-point account. It does not fabricate API responses or bypass purchase verification.

From the local server directory, `python3 deploy/verify-live.py` verifies public TLS, all demo logins, leaderboards, authenticated sync, repeated uploads, rep updates, access guards, admin forms/redirects/cookie path, and existing sites. It creates and deletes one temporary QA account and verifies deletion. It saves a private demo-credentials attachment under the active Hermes profile workspace; credentials/tokens never go to logs.

## Mobile

`AUTH_BASE_URL` is `https://siteclinch.com/demos/repbreak`. Authentication, sync, leaderboard and purchase transport share it. Release uses the server; existing debug builds retain their test mock. Sign out of the local offline-admin identity before using a demo server account. The old unsupported `/v1/leaderboard/scores` request is removed: server session logs provide ranking points.

Store purchase verification still needs real Apple/Google configuration for live purchases; demo seeding does not grant fake paid entitlements.

## Leaderboard moderation

Check the authenticated admin queue at `GET /v1/admin/leaderboard-reports` regularly. Each entry contains the reported display name snapshot and the target's user ID. Inspect the corresponding account in Admin → Users; use the existing account suspension control if warranted. After handling a report, `PATCH /v1/admin/leaderboard-reports/:id/reviewed` removes it from the pending queue. Reports and blocks are account-scoped and removed by cascading account deletion. Never use a real player's account for deployment smoke tests.

## Security audit

Deployment dependency overrides update Handlebars, Lodash, YAML parsing, proxy address parsing, query parsing and Nest's multipart/body parsers. Production dependency audit after the update reports zero high/critical findings and eight moderate findings in Nest/file-type/UUID-related dependency paths. These remaining findings require follow-up dependency/framework work; this is a demo deployment, not a clean production security attestation. Dev-only tooling has additional advisories and is pruned from the runtime image.

## Full identity migration

The old deployment was dumped/restored into the renamed database with user/session/score counts checked before and after. The retired stack and old public path are no longer active. `/opt/repbreak-demo/backups` retains the database dump, former source/env directory, and Nginx rollback configuration; the old Docker volume remains offline for rollback. Do not treat legacy names inside these backups or the one-time migration scripts as live resources.

Local project root is `/Users/vlad/Documents/AppDev/repbreak`. iOS workspace/scheme are RepBreak, bundle `com.milleniumgroup.repbreak`; Android package is `com.repbreak`. Local SQLite is `repbreak.db`. These are separate installation identities, so old on-device data/purchases do not automatically transfer. Store listing/product configuration is separate from builds. The existing GitHub origin remains unchanged until authenticated repository rename is possible. Protected agent-instruction files were left unchanged rather than bypassing an unapproved write.

## Rollback

Remove only the RepBreak include from the SiteClinch HTTPS block, validate and reload Nginx. Stop only project `repbreak-demo` if needed, preserving its named volume and `.env`. Do not restore an old whole SiteClinch backup over newer unrelated changes. Database migration rollback requires the matching backup because down migrations can remove added data.
