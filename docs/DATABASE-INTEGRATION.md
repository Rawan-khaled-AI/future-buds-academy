# Database integration layer — 2026-12-27

## Scope
This adds server-only connection infrastructure to the verified MariaDB
foundation. No schema, migrations, dependency versions, UI, student form
fields or business requirements are changed. The existing local .env remains
unchanged. The public health route remains liveness-only; /api/ready checks
database connectivity and returns only ready (200) or unavailable (503).
It does not prove migration status, full application health or backups.

## Runtime contract
- Import getDatabase() only from server modules. It constructs a Prisma
  client lazily, reuses a pool within one Node runtime (including hot reload),
  and never reads secrets at import/build time. Do not disconnect per request.
  Next may have separate runtime instances, each with its own pool.
- DATABASE_URL is a mysql:// URL, with percent-encoded credentials. Default
  port 3306; local Docker uses 3307. Runtime accepts localhost/127.0.0.1 over
  local TCP. Non-loopback TCP requires DATABASE_TLS=required and verified
  server certificates; never disable certificate verification. If hosting
  requires a different hostname, socket or trusted CA, verify the actual
  connection with support before launch. URL query parameters are rejected;
  pool settings are passed to the driver, not encoded in the URL.
- Connection limit 5 per Node runtime, minimum idle 0, connect 5s, acquire
  8s, idle 60s, query 5s, socket 10s, UTC. These are conservative starting
  values, not a throughput guarantee. Count every live runtime, deploy
  overlap and migration process against Hostinger's actual quota. Do not
  increase pool size without measurement. Avoid long work in HTTP requests.
- Use only parameterized queries/Prisma model operations. Avoid raw unsafe
  SQL, query/body logging and exposing ORM messages. toDatabaseError()
  maps known conflict/not-found/availability codes to existing AppError
  codes; unknown errors become INTERNAL_ERROR. It does not authorize
  records or replace feature-specific validation. No blind retries.
- Readiness uses a parameter-free SELECT 1, shares an in-flight probe and
  caches either result for 10 seconds per runtime. The HTTP response itself
  is never cached and is noindex. It is intentionally not a DB/schema
  inspector. Retain /api/health for process liveness. Add endpoint monitoring
  only after the hosting deployment is validated.

## Testing
Unit tests run with npm test, no database. scripts/db-local.mjs test runs
both integration suites on the guarded local database only. Existing CI
already runs these commands on its disposable MariaDB. Check readiness
on a production build while the local container is running, then stop the
test container and verify liveness stays 200 and readiness becomes 503
(after its 10-second cache). Restart and confirm readiness recovers; do
not perform outage testing on a live client deployment. Test with no
DATABASE_URL at build in CI.

## Release constraints
Hostinger Web Single is the intended target. Official documentation
supports Next.js/Node.js 24 and MariaDB; exact plan/server version,
connections, migration access, deployment and restore gates remain
pending. Docker is only a local/CI service. No production migration at
build, no public database port, no production credentials in Git.
Authentication, active admin enforcement, request abuse protections,
CMS business operations, content approval, durable media, SEO and
backup/restore are separate, not implemented by this layer.

References:
- https://www.hostinger.com/support/1583226-which-database-management-system-is-used-at-hostinger/
- https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
- https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
