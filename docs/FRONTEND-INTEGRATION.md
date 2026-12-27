# Frontend integration — functional preview (not approved UI)

## Purpose
Use the existing public-only projections and request APIs without changing
existing MariaDB records/schema, admin dashboard, packages, auth or hosting.
The original placeholder home page is the only existing file replaced. All
new public layout/CSS are confined to the public route group. The neutral
semantic shell is disposable; typography, branding, motion, images, marketing
copy and final layout remain subject to client approval. Arabic and English
public labels are technical preview copy, not approved marketing text.

## Routes
- /ar and /en: enabled home blocks, small published course/teacher/review previews
- /{locale}/about: enabled blocks (intro, vision, mission, goals, features)
- /{locale}/courses: server-side course search, subject/stage/grade/age filters,
  pagination; select a course to see its detail and request registration
- /{locale}/courses/{slug}: locale-specific slug, approved public fields,
  published teacher associations, optional displayed price, alternate slug
- /{locale}/teachers, /{locale}/reviews: published lists with pagination
- /{locale}/contact: approved contact and social links, inquiry form
- /{locale}/register: general request or selected published course (?course=slug)
- /{locale}/privacy: current published notice
- Existing /{locale}/admin routes, all previous API paths unchanged

Only published/eligible content, enabled blocks, consent-approved reviews,
configured contact/socials and approved referenced media are rendered. Prices
appear only if returned by the public projection. Empty optional blocks are
omitted; publicly unavailable course detail returns 404. No fake marketing
claims, placeholder photos, reviews, courses, or teacher records. No WhatsApp
link until both official number and valid approved public template exist.
Click-to-chat only: visitor sends manually; no database registration created.

## Architecture
- src/server/public/read.ts: server-only public service facade, React request
  caching, dynamic Node rendering, no self-fetch/host-header trust.
- src/lib/public/model.ts: pure typed public contracts, safe link/form/filter
  helpers; src/lib/public/submission.ts: same-origin JSON submit contract.
- src/components/public: replace presentation only when design is approved;
  preserve API/read contracts, validation and error handling.
- Public metadata is generated for locale pages and course detail, including
  configured canonical origins and alternate languages. All public routes
  intentionally use noindex,nofollow until launch. Canonical URLs use
  APP_BASE_URL, not request Host. No final sitemap, social metadata, analytics,
  robots policy or search-console submission yet. Remove preview noindex only
  after explicit launch approval, keeping admin/API noindex intact. Noindex is
  not access control; do not deploy the unapproved preview publicly.
- No new npm dependency or hosting service. Media uses existing optimized
  WebP endpoint, explicit dimensions and unoptimized Next Image (avoid stale
  visibility in shared optimizer cache). No public content is fetched at
  build time, no ISR/persistent cache for revocable records.
- Links are same-origin for forms/images; WhatsApp allowlist and existing
  social schema are preserved. Text is rendered as React text, not raw HTML.
- Accessibility baseline: semantic landmarks, skip link, labelled fields,
  focus outlines, native form validation, status/alert messages, keyboard
  navigation, actual RTL/LTR from locale root and existing theme switcher.
  Final visual and assistive-technology audit remains mandatory.

## Registration and inquiry behavior
No student accounts, payments, classes, emails or automatic messaging.
Registration supports exact age (4–120), active stage and dependent grade
where required, optional course selected via catalogue CTA, optional guardian
name/number and notes, required WhatsApp number, versioned guardian consent or
adult consent only when available and age >=18. The backend remains the ultimate
validator of the course/grade/age relationship. General registration does not
invent a subject or course. Inquiry requires name/topic/message; phone and
WhatsApp optional. Both forms are disabled until approved privacy exists.
Inquiry acknowledgement is UI-only; the existing API does not store a
registration-style versioned consent record for inquiries.

The form normalizes Arabic/Persian numerals and formatting but does not guess
the country code. No PII in URLs, localStorage, browser logs or analytics.
The client creates a random UUID only for a submitted payload. A network
failure, server failure or malformed success freezes the exact request and
offers retry with the same UUID; no duplicate logical requests. A known
rejection allows correction and a new request. On conflict, fetch the latest
notice and require fresh acknowledgement; retain form inputs if possible. If
course/taxonomy has changed, reload the page and select valid content again.
If a retry is uncertain and the user leaves the page, the in-memory UUID is
lost; do not present retry across page reloads as exactly-once delivery.
Confirm only if the API returns {ok:true}. Browser-generated Origin must equal
APP_BASE_URL; use http://localhost:3000 locally and actual HTTPS origin at launch.
No secrets are sent to the client.

## Local acceptance
1. Ensure existing MariaDB container is healthy and old server stopped.
2. Extract ZIP into project root; review git status (only placeholder public
   home replaced, other files new). Run lint, typecheck, unit tests,
   node scripts/db-local.mjs test, build and audit. Start the production server.
3. Open each listed route in both locales; a fresh database shows honest empty
   states, registration and inquiries unavailable until approved policy.
4. Use clearly synthetic disposable records on local DB only; in Admin create
   active stages/grades/subjects, course draft and published sample, teacher,
   review with permission, configured contact, public WhatsApp template and
   temporary local-only policy. Verify draft/disabled/hidden price are not
   shown, archived course detail is 404, new approved records reflect after
   reload, and media detaching removes visibility. Do not publish samples
   on real domain or use real student information.
5. From a published course click registration; check course context, stage
   and grade constraints, exact-age interval, optional notes, consent disabled
   before selection, then submit. In the admin dashboard verify one record
   appears and WhatsApp prepares the expected message with snapshots. Check
   inquiry with and without optional numbers. Do not send test WhatsApp chats.
6. Test network failure/retry using devtools with a disposable request; verify
   no duplicate record when the same in-memory request token is retried.
   Check privacy version change in a second admin tab with an unsubmitted form.
   Reload if the catalogue changes during submission.
7. Test mobile widths, keyboard, screen reader, dark/light, both locales,
   filter paging and invalid route, browser console, no sensitive query strings.
8. Remove/discard synthetic local data via admin and keep real approval for
   production. Do not use database reset or destructive migration.
9. Verify admin is still protected and noindex remains in public HTML.
10. Git review and CI, then final approved UI integration. Actual Hostinger
    compatibility requires testing target plan Node runtime, dependency build,
    database connection, same-origin HTTPS POST, data/media persistence and
    backup/restore. No production deployment is performed by this ZIP.

## Verification boundaries
Unit tests exercise validation, filter relationships, links, token transport,
network failure and success criteria. The full browser-to-local-database
acceptance and production hosting smoke checks must be performed on the actual
project. Tests do not prove security, accessibility or legal compliance.
