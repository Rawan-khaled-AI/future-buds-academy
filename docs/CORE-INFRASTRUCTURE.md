# Core infrastructure baseline

Aligned with SRS v1.0 and SAD v1.0. This is an incremental addition to the
existing localization and theme foundation, not a replacement.

## Boundaries

- `src/app`: request handling and rendering. `/api/health` is intentionally
  outside localized routing and reports process liveness only.
- `src/config`: pure configuration validation (no runtime secret reads).
- `src/server`: server-only environment access, HTTP error translation, and
  sanitized operational logs.
- `src/lib`: reusable domain-neutral application error codes.
- `src/features`: create feature modules as real use cases are implemented;
  do not create empty folders or generic repositories.
- `tests/unit`: Node-based Vitest tests using synthetic inputs only.

Routes call feature services directly. Future protected actions must perform
authorization on the server for every private read and write. These helpers
do not themselves provide authentication, throttling, CSRF protection,
database readiness, or production security certification.

## Environment

Copy the example to .env.local if local configuration is required. Never
commit real credentials. The current base URL is optional so the CI build
does not need production secrets. The getter validates explicitly provided
values when invoked. Before deployment, configure the approved HTTPS origin.
Introduce required database and authentication variables, scoped runtime
validation, and readiness checks with their corresponding features.

## Error contract

Public HTTP failures have a fixed error code and a server-generated request ID.
Localize those codes at the presentation boundary. Do not return raw
exceptions or validation input. Operational failures have allowlisted fields
and no request body, credentials, or personal data. Expand allowed operation
names as real features are introduced; do not pass user-provided log labels.

## Verification

Run npm run lint, npm run typecheck, npm test, npm run build, npm audit.
Start the production build and GET /api/health; it must return
{"status":"ok"} with HTTP 200 and no-store. Recheck /ar and /en. Add
npm test to the existing CI workflow before build. Commit the lockfile and
the non-secret .env.example; do not commit other .env files.

Database integration, auth, actual storage persistence, backups, approved
visual design and deployment validation remain separate gates.
