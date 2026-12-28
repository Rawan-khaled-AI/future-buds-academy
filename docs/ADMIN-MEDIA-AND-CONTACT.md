# Admin media and contact improvements

## Scope
- A shared accessible upload control: drag/drop, keyboard file chooser, local preview, bilingual alt text, explicit approval, existing 8 MiB input limit.
- The media library shows image-count and storage usage; all files still use database-v1 and the existing server-side validation, compression, quotas, authentication and audit.
- Teacher, course and review editors have an optional inline image picker. Uploading stores the approved file privately; saving the record attaches the selected image in its content transaction. A cancelled record leaves any uploaded file in the library for reuse. Omitted imageId preserves an existing reference, explicit null detaches it without deleting the file.
- One optional review image per review, preserving existing bilingual text and review permission requirement. Published and permission-confirmed reviews show their images. Draft/revoked or archived review images are not public via that review. Existing images linked to other published content still follow those links.
- The new nullable Testimonial.imageId foreign key is additive; never reset or reinitialize the database. Back up and verify before migrate deploy, on both local and eventual deployment systems.
- WhatsApp action on both request lists and details uses the existing server-rendered approved template for the original request locale and stored recipient number. It opens a validated wa.me URL, with a fallback anchor if popups are blocked. Missing/invalid numbers or templates do not generate an invented message. No automatic sending, sender selection, or status change.
- No new dependencies, connection settings, upload limits, auth changes, or real/test content inserted by migration.

## Local release gate
1. Stop the server and create and verify a fresh backup of the existing local MariaDB.
2. Extract this patch at the project root. Run db:validate, db:generate, node scripts/db-local.mjs deploy, then status.
3. Run lint, typecheck, npm test, build, db-local test, npm audit, npm audit --omit=dev and e2e-local (disposable container; no messages sent).
4. Start production server. Verify the image chooser/preview in both languages and modes, add a draft teacher and test attaching a permitted image, verify publication and archive, select/reuse existing media, add an approved review with optional photo, test request WhatsApp links with a controlled recipient and do not send unintended messages. Check all existing forms and public pages. Use release-smoke-local and check-registration-taxonomy. Test browser responsive layout and Lighthouse separately.
5. Review git staged files, never include .env, private backups, generated clients or real personal data. Commit and push only after checks pass.

Verification in the source workspace: database schema validation, generation, lint, typecheck, 210 unit tests, production build, E2E script syntax. Docker/MariaDB and real browser interactions were not available in this workspace; the release gate remains open until they are verified locally.
