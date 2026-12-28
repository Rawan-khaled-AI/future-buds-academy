# Admin authentication and authorization — initial implementation

## Scope and decisions
One privately provisioned administrator. No student accounts, public sign-up,
OAuth, email verification service, password-reset email, invitations or role
management UI. Internal email is a login identifier only, not a public contact
or student registration field. This phase adds server endpoints and guards,
not an approved login/dashboard layout. Do not publish a demo admin account.

Better Auth 1.7.32 uses the existing Prisma 7.10.1 client and MariaDB schema.
No schema or initial migration changes. The adapter uses the same lazy shared
pool. Configuration is loaded on demand so a credential-free CI build works.
Pin dependency and commit package-lock.json. Review security advisories and
test before updates; no forced dependency upgrade.

## Runtime and routes
- Set APP_BASE_URL to the canonical public HTTPS origin in production. Local
  HTTP is allowed only on localhost or 127.0.0.1. TLS and Secure cookies must
  be confirmed on real Hostinger. Generate independent 32-byte random hex
  BETTER_AUTH_SECRET and AUTH_RATE_LIMIT_SECRET in the ignored runtime env.
  Do not copy local values to production or use NEXT_PUBLIC_ variables.
- POST /api/auth/sign-in/email accepts only JSON email and password, with an
  exact matching Origin. No redirects, arbitrary callbacks, role fields or
  untrusted forwarded host/IP. POST /api/auth/sign-out accepts same-origin
  requests. All other Better Auth HTTP paths are blocked, including sign-up.
  Sign-in/out return only ok or a safe error code, preserving Set-Cookie
  headers but not exposing the library session token or user payload.
- GET /api/admin/session requires a valid cookie, live database session and
  active admin. Returns only id and display name, never credential fields.
  Every protected page/loader, Server Action, read, upload and mutation must
  independently call requireAdmin() on the server. For admin mutations also
  verify the same canonical origin and validate allowed input. Hiding UI,
  middleware and robots rules are not authorization.
- Sessions expire after 8 hours, no rolling refresh or cookie data cache.
  HttpOnly, SameSite=Lax, Secure over HTTPS, host-scoped cookies.
  Sign-out revokes the database session. Deactivated admins cannot log in or
  access protected endpoints with an existing cookie. User creation via
  Better Auth is disabled; the private provisioning script uses a password
  hash from Better Auth, a fixed owner ID, and atomically creates user/account.
- Session IP and user-agent are not retained by this implementation.
  Disabled built-in HTTP limiter is replaced by an atomic DB limiter at the
  only public login boundary. Fixed global maximum 10 attempts/minute; denied
  requests do not invoke password hashing. HMAC-keyed window identifiers,
  no raw IP/email tracking. Saturation returns 429 + Retry-After. This is a
  deliberate conservative baseline for a single admin before Hostinger proxy
  header validation; someone could temporarily exhaust the shared quota.
  Verify trusted proxy headers/edge abuse protection before launch, and
  evaluate a stronger anti-abuse strategy if the quota is attacked. No blind
  trust of X-Forwarded-For. First attempt per window removes expired buckets
  for its own key. Schedule expired session/obsolete rate bucket cleanup
  (including secret rotation) before release. Never auto-delete real users.
- No raw exception, request body, password, session token or DB query logs.
  Better Auth telemetry and raw logger are off. Auth/administrative audit
  events on content and lead mutations belong to the next services phase.

## Local provisioning and test
Run npm install --save-exact better-auth@1.7.32; npm run db:generate.
Check npm audit and npm audit --omit=dev before proceeding.
Run scripts/init-local-auth.mjs once (safe to repeat, never overwrites).
Use scripts/provision-local-admin.mjs only on the guarded local MariaDB,
with email/password provided via temporary process environment by a masked
terminal prompt. Use a unique strong password (14–128 characters).
It refuses a database with existing admins; no automatic reset or replacement.
Do not provision a production account with this local script.
Run npm run lint, npm run typecheck, npm test, node scripts/db-local.mjs test,
npm run build. The integration suite uses a synthetic isolated admin, random
test secrets, and cleans up only its own user/buckets. Existing local admins
are not modified. CI uses its disposable MariaDB and runtime test secrets,
so no GitHub auth secrets are needed. Run smoke-local-auth.mjs with local
credentials while the production build is running at localhost:3000.

## Release gates
Verify actual Hostinger HTTPS, origin, reverse proxy rules, cookie behavior,
database permissions and private production admin provisioning/recovery
procedure; test rate limits, revocation, backup restore, authorization for
all delivered routes and mutations, request size limits and monitoring.
This is an initial tested authentication layer, not a claim of complete
application security or a production penetration test. UI/accessibility,
content, SEO, client approvals and handover are still separate acceptance
work, implemented continuously as features are built.

References: https://better-auth.com/docs/reference/options
https://better-auth.com/docs/reference/security
https://better-auth.com/docs/authentication/email-password

## Explicit owner credential changes from private configuration
The runtime continues to authenticate against the Better Auth password hash
and database sessions. It does not compare a plaintext environment password
on requests or automatically overwrite credentials on deployment.

For local maintenance, stop the app, take and verify a private backup, and
temporarily add `FUTURE_BUDS_ADMIN_EMAIL` and `FUTURE_BUDS_ADMIN_PASSWORD` to
the ignored .env (14–128 characters; use a strong unique password).
Run `npm run db:generate`, then
`node scripts/sync-admin-credentials.mjs local --preview` and, after verifying
the target, `node scripts/sync-admin-credentials.mjs local --apply`.
Preview never writes. The single fixed owner is created only when no users
exist, or updated in place. Email/password changes and session revocation
are transactional with an audit event. Identical values do nothing. An
unexpected or deactivated account configuration is refused. No credentials
are printed. Remove the temporary password from .env afterwards (login
still works); keep it in a password manager. Restart and test login.

For production, run the same command with `production` instead of `local`
only from a verified private maintenance shell with the app stopped,
migrations applied, a verified backup, and the approved production
runtime DB/auth settings and temporary credential inputs injected as server
environment variables. No local .env or development database is used.
Remove the temporary credential inputs before starting the app. Never add
this command to deployment hooks, build or startup. Actual Hostinger
maintenance-shell support and production procedure still require validation.
