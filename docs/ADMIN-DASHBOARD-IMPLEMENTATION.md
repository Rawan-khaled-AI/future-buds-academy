# Admin dashboard implementation

## Scope
The internal bilingual admin experience uses the previously implemented,
tested API boundaries. No new migrations, dependencies, secrets, admin
accounts, public site redesign, or hosting service. The neutral teal accent,
system typography and FB initials are provisional internal design choices,
not the approved public brand or logo. Review the admin design with the
client before final handover. Real content is never seeded.

Routes:
- /ar/admin or /en/admin redirects to overview.
- /ar/admin/login or /en/admin/login.
- /{locale}/admin/{section}: overview, registrations, inquiries, courses,
  teachers, stages, grades, subjects, pages, reviews, media, settings, socials,
  templates, privacy. Unknown sections return 404.

Each protected route is force-dynamic (no prefetch of private data), checks the
existing requireAdmin server guard, and redirects unauthenticated visitors
to locale login. If the session service is unavailable, render only a safe
unavailable message. All operations still perform independent backend checks.
The existing ThemeSwitcher is reused, including system/light/dark and root
RTL/LTR. Admin styles are scoped, leaving the public design unchanged. Private
pages are noindex/nofollow and no-referrer; API responses stay no-store.
Navigation uses full document loads rather than cached private route previews.
A periodic/focus session check and persisted-page restore reload reduce stale
session UI. No passwords, session tokens or lead data stored in localStorage,
URLs or client logs. Disable auto-sending WhatsApp; open the generated fixed
wa.me URL only from an explicit second click. Confirmation required for
permanent private request/image deletion; backend protects references.
The same-origin API sets HTTP-only authentication cookie as before. No public
sign-up or reset email; admin provisioning stays in the existing private flow.

## Modules
- Overview: backend request/inquiry counts (including new), navigation.
- Registrations/inquiries: POST search (no PII in URL), status filters, stage
  filter for registrations, pagination, details, edit contact fields,
  prepare/open WhatsApp, manually mark contacted, explicit deletion.
- Taxonomy: create/edit, activate/deactivate stages, grades and subjects.
- Courses: bilingual content, status, optional price and visibility,
  age range, subjects/stages/grades/teachers; preserves existing relations
  and stable slugs on edit. Course/teacher/review archive instead of hard delete.
- Teacher and review bilingual forms; permission required before review publish.
- Page block content and enable/disable; stable page/block keys.
- Academy contact and platform settings; only valid links and numbers.
- Media: authorized raw image upload, private previews, alt in both languages,
  attach/replace/detach logo/course/teacher/page slot, delete unused with
  confirmation, list storage usage. The underlying DB stores binary output.
- WhatsApp: three purposes by language, editable templates and token helpers.
- Privacy: list historical localized versions and publish new approved
  bilingual version. Old consent is immutable.

Structured forms map read DTOs to strict write schemas, excluding server-owned
IDs/timestamps and image foreign keys. Media links are separately managed.
Related option selectors fetch bounded pages (up to 500 records per type);
if exceeded, surface an error instead of silently dropping associations.
For production growth consider searchable paginated relationship selectors.
No automatic approval or translation generation. Copy, photos, colors and
font choices must be approved. Status PUBLISHED/active/enabled controls
visibility; fields left optional/unavailable remain blank. No payment, LMS,
student accounts, marketing automation, export or email notification.

## Local acceptance
1. Stop any running old server. Apply package ZIP in repo root.
2. Existing npm run lint/typecheck/npm test/node scripts/db-local.mjs test/
   npm run build/npm audit, then npm run start.
3. In private/incognito browser open /ar/admin/overview -> sign in redirect.
   /en/admin/overview -> English login. Enter existing local admin (not student).
   Verify wrong password gives generic safe error. Sign out -> protected route
   redirects again. Do not share credentials/screenshots containing PII.
4. Open each module; empty states are legitimate on clean local DB. Switch
   Arabic/English and theme. Test mobile 375–390 width and keyboard focus.
5. Use approved local records or clearly synthetic disposable local fixtures,
   never publish test content on real domain. Check drafts hidden, optional
   prices hidden, relationship editing, no wrong grade, approval prompts.
6. With a safe synthetic local image test upload, bilingual alt, attach to
   draft, preview, detach and delete. Avoid overwriting actual approved logo.
7. Verify registration/inquiry workflow using existing isolated integration
   tests, then final end-to-end public forms when UI is implemented. No actual
   WhatsApp send required for testing (check prepared text only).
8. Check browser console and GitHub Actions. Production testing must cover
   real Hostinger HTTPS, canonical APP_BASE_URL, secrets, auth revocation,
   server cache for private responses, data retention, image persistence
   across redeploy and backup/restore. The public UI and acceptance are next.

No preview route or mock records are included.
