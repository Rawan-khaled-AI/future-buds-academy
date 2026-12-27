# Pre-UI release baseline

## Prerequisites
Frontend Integration must already have been applied and checked. Commit that
baseline separately before extracting this package. No migration, runtime
dependency, real admin password, phone credential, or client branding added.
Replacements are narrow but based on previously delivered files: review
diffs before staging. Existing settings JSON may contain a legacy WhatsApp
number; it is never used for official WhatsApp links after this update.

## Fixed academy WhatsApp
Add to the local .env (not committed) and the same names to Hostinger runtime
environment configuration:
```dotenv
ACADEMY_WHATSAPP_PHONE=
SITE_INDEXING_ENABLED=false
```
Set ACADEMY_WHATSAPP_PHONE to the actual academy number in international
format with + and digits only, e.g. +20 followed by the mobile number without
the initial zero. Do not use the example as a real destination. Missing or
invalid value disables the public chat link; no fallback to the database.
Copy ONLY the empty placeholder and false into .env.example, never the
actual number/secrets. Restart the app after changing runtime environment.

The existing officialPhone remains editable for normal telephone contact.
The admin settings editor no longer accepts a WhatsApp number and the write
service rejects non-null legacy field values. The database schema is unchanged.
The public WhatsApp endpoint reads ACADEMY_WHATSAPP_PHONE and the published
language-specific PUBLIC_CONTACT template. No template, no chat link.

Click-to-chat wa.me links specify the recipient, not the sender. The visitor
opens the fixed academy number with the approved message. In the dashboard
the recipient is the student's number and the message contains the saved
student/grade/subject. To send from the fixed academy identity, the admin
must be signed in to WhatsApp/WhatsApp Web with the official account.
No automatic sending or sender authentication via a .env number. If that
becomes a requirement, it is a separate official WhatsApp Business Platform
integration, with consent, approved templates, account and provider charges.
Do not message test numbers.

## Run quality and release checks (local)
Stop any old application instance. Keep the normal MariaDB compose running.
```powershell
node scripts/check-release-config.mjs local
npm run lint
npm run typecheck
npm test
node scripts/db-local.mjs test
npm run build
npm audit
npm audit --omit=dev
node scripts/e2e-local.mjs
```
HTTP E2E creates a new randomly named MariaDB 11.8 container bound on a
random loopback port; applies actual migrations, creates a synthetic account
with generated credentials, starts the production build on a random
loopback port, exercises actual HTTP endpoints and SSR, and removes only
its own container. No credentials displayed and real .env is not read by
the script; the child server's required settings are overridden. No external
messages or actual academy records. A passed run covers auth, denial,
origin, course draft/publish/archive, hidden price, fixed WhatsApp, media,
privacy, registration deduplication, inquiry, follow-up, revocation, and
synthetic backup restoration including image hash. It is not browser
automation or a full penetration test. Test keyboard, mobile, theme,
language, and real form interaction manually now and re-run after approved UI.

An opt-in GitHub workflow **Isolated production HTTP E2E** runs the same
scenario via workflow_dispatch after the normal CI is green. It does not
replace or edit the existing workflow. No secrets needed. If Docker fails,
review last printed stage; do not run destructive resets. If cleanup fails,
remove only the explicitly reported isolated container, never normal compose
volumes. The E2E script checks the built application; re-run build after
changes before running it.

## Backup and recovery
Do not back up while application writes or schema changes are occurring.
Stop local dev/start server (Ctrl+C) but keep MariaDB compose healthy.
```powershell
node scripts/backup-local.mjs backup
```
The script checks local DB URL and expected Docker labels and loopback
binding. A complete SQL dump with hex BLOBs, SHA-256 manifest, counts and
file size is saved in a private directory ~/.future-buds-backups outside
Git. It prints the exact verify command. Execute that command locally.
```powershell
node scripts/backup-local.mjs verify "PASTE_PRINTED_BACKUP_PATH"
```
Verification validates file checksum, restores to a separate randomly
named Docker container without external networking, compares selected row
counts and image payload hashes, and removes that temporary container.
This never restores into future_buds_dev. The backup includes student data,
auth hashes and media: keep it private and encrypted at rest, with restricted
file access (Windows ACLs/BitLocker; POSIX permissions are requested but not
a Windows guarantee). Never send a SQL dump or credentials in chat, commit
them, or sync them to an unapproved storage account. Verify only backups
you created yourself; the hash is an integrity check, not a signature.
Counts are sanity checks, not row-by-row validation. Actual Hostinger
backup schedule/retention and restore on a staging DB remain release gates.
Record recovery time and last successful restore, document retention with
the client, and maintain a recovery copy separate from the hosting account.
Never use db push --force-reset, migrate reset, docker compose down -v.

## Security review
Global headers: nosniff, deny framing, no-referrer, restrict unused
camera/mic/location/payment permissions, baseline CSP (frame-ancestors,
base-uri, object-src, form-action). This is deliberately not a complete
script CSP because Next hydration and the saved theme implementation need
a verified nonce/hash policy; finalize script restrictions after UI and
test hydration. Disable X-Powered-By. Admin and auth responses retain
private/no-store/noindex. Existing session, same-origin, rate limits and
bounded media validation remain. Rate limiting can still be exhausted by
abuse; provider-level limits and monitoring must be evaluated. Final
security assessment and audited dependency updates are ongoing, not
guaranteed by a green test. Do not set HSTS for an unverified domain; use
validated HTTPS/HSTS configuration at launch.

## Technical SEO
Default SITE_INDEXING_ENABLED=false intentionally returns empty sitemap,
robots disallow-all and non-indexable metadata. Neither robots nor noindex
is authentication: do not expose the unapproved preview publicly.
After client approval, confirmed canonical HTTPS domain, content, sitemap,
privacy notice, SEO text, and production acceptance, explicitly set
SITE_INDEXING_ENABLED=true at runtime and redeploy/restart. Sitemap lists
locale pages and approved published course slugs, with alternate languages.
It excludes admin, API and registration. Register maintains noindex even
when indexing enabled. Sitemap bounded to 5000 courses per locale; split
for bigger catalogues. Check live robots and actual rendered metadata,
Search Console registration, approved descriptions, OpenGraph, accessibility,
Core Web Vitals and final performance after UI.

## Hostinger preflight and handover
- Verify chosen plan supports full-stack Next.js Node runtime 24.x, not
  static export; compare exact package engines and native sharp build.
- Connect existing GitHub main repository with minimal required permissions.
  Select Node/npm, build command npm run build, start npm run start where
  configurable, deploy root. No Docker required for managed Node app.
- Create production MariaDB separately from app code; create restricted
  application database credentials; if remote, verify certificate TLS.
  Never point production at the local development/shadow database.
- Configure APP_BASE_URL as canonical HTTPS origin, DATABASE_URL,
  DATABASE_TLS, BETTER_AUTH_SECRET and AUTH_RATE_LIMIT_SECRET (independent
  random 64 hex values), ACADEMY_WHATSAPP_PHONE, SITE_INDEXING_ENABLED=false.
  Do not upload local MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD, SHADOW_DATABASE_URL
  or administrator credentials to the app environment. Keep secrets outside Git.
- Run node scripts/check-release-config.mjs production in the actual runtime
  environment; this checks format, not connection or host plan suitability.
- Back up first, then run checked-in Prisma migrate deploy with approved
  production credentials in a restricted migration context (do not run
  db-local.mjs or E2E on Hostinger). Confirm actual mechanism in hPanel
  before deployment; don't combine migration with build blindly.
- Provision production admin privately once; current local-only provisioning
  script refuses production. Prepare a separate reviewed production
  provisioning procedure during actual hosting setup; no default password.
- Smoke /api/health, /api/ready, HTTPS cookie, origin, login/logout, form,
  media, sitemap, backups, no session token or personal data in logs.
- Verify persistence after redeploy, connection budget, quotas, error
  monitoring and recovery. No production is deployed by this package.
- After approval finalize UI and run real-browser E2E, performance,
  keyboard and screen-reader checks; obtain client sign-off and hand over
  admin guide, maintenance and recovery procedure. Final SEO enabled only
  after these gates.

## Architecture review notes
Public pages use published-only server projections and same-origin POST
services. Admin uses authorization at both page and API, bounded lists and
protected media. MariaDB storage and migration files remain unchanged.
Official number is singular server-side configuration; database is source
for message copy and all other editable approved content. UI remains
temporary. Do not seed production samples. Remaining risks: infrastructure
limits, client privacy/retention sign-off, real account sender selection,
production restore, browser accessibility and final security/performance
checks. No claim of zero vulnerabilities or full production readiness.
