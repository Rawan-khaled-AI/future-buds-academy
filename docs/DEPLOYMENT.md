# Deployment & Release Runbook
**Version:** 1.0 | **Status:** draft until hosting gate passes

## Environment rules
Local/test, restricted preview if affordable, production. Separate databases/media and secrets. Never run dev migration/reset or synthetic seed on production. Client owns domain and hosting; confirm delegated access. Keep Git private. Actual Hostinger account UI, commands and pinned versions recorded after proof of concept.

## Preflight
- H-01–H-07 pass; H-08 optional decisions recorded.
- Required SRS acceptance tests pass, approved content/assets present, client sign-off.
- Review changes, lockfile, migration SQL and compatibility with previous application version. Backup DB + media; verify recent isolated restore.
- Confirm SSL/DNS, runtime secrets, database pool limits, media settings, logging, privacy text and admin credentials through secure channel.
- Prepare release commit/tag and last-known-good commit. Ensure no unrelated auto-deploy.

## Release steps
1. Run CI checks on exact candidate: install from lockfile, lint, typecheck, tests, build.
2. Deploy candidate to isolated preview, run migration rehearsal and smoke. Approve.
3. Take pre-release backup; apply reviewed production migrations through verified supported mechanism for pinned ORM; check status. No destructive schema reset.
4. Deploy approved Git commit through Hostinger supported integration. Verify build and restart; confirm HTTPS and correct env configuration without exposing values.
5. Smoke test approved public routes, both languages/themes, course filtering, safe synthetic test registration/inquiry where authorized, admin login/CRUD, WhatsApp link (do not send real messages), media retrieval. Remove authorized synthetic test records using controlled procedure.
6. Confirm old existing records and assets intact. Check error logs and backup status. Record commit, date, migration and evidence.
7. Submit sitemap through authorized Search Console if requested; no ranking guarantee. Complete client handover.

## Rollback / failure
Stop release if migrations, auth, persistence or smoke checks fail. Restore previous app release only if schema remains compatible. Prefer forward-compatible migration/fix; app rollback is not DB rollback. Never restore backup over live data without assessing/new writes, owner approval and recovery plan. Preserve incident evidence, reconcile data and retest. Follow BACKUP-RECOVERY.md. Record actual outage and limitations.

## Environment values
DATABASE_URL, auth secret/name per chosen library, APP_BASE_URL, media driver/root if verified, optional mail settings only when approved. Server-only secrets stay outside repo; .env.example contains placeholders, not real credentials.
