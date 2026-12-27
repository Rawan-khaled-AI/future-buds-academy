# Backend services: catalog and content (phase 1)

## Scope

This increment extends the existing Next.js / Prisma / MariaDB / Better Auth
foundation. It does not introduce a new dependency, migration, environment
variable, hosting service or UI design. No real or invented academy data is seeded.

The administrator can create, read and edit educational stages, grades, subjects,
courses, teachers, testimonials, page blocks, contact settings and social links.
The visitor can read only the public projection, in Arabic or English.
The content editor must provide the approved Arabic and corresponding English
translation; the application does not automatically translate or publish copy.

## Module boundaries

- `src/server/content/schemas.ts`: strict input contracts and business validation.
- `src/server/content/admin.ts`: server-authorized writes, transactions, audit
  events and bounded administration queries.
- `src/server/content/public.ts`: allowlisted public data and localized queries.
- `src/server/content/http.ts`: auth guard, same-origin mutations, bounded JSON,
  safe HTTP error responses.
- `src/app/api/{admin,public}/content/[resource]/route.ts`: Node.js route adapters.

## Admin API

Base: `/api/admin/content/{resource}`.

| Resource | Purpose |
|---|---|
| stages | Bilingual education stage, stable code and active flag |
| grades | Bilingual grade belonging to a stage |
| subjects | Bilingual subject |
| courses | Translations, classification, teachers, age range, optional price |
| teachers | Bilingual name and optional professional profile |
| reviews | Approved testimonial, optional approved first name |
| pages | Approved bilingual text blocks |
| settings | Public academy contact settings (single id: academy-contact) |
| socials | Individual HTTPS social-platform link |

- GET list: `?page=1&limit=20&q=...`; response `{items,total}`.
- GET detail: `?id=...`; missing id returns 404. Use page 1 for detail.
- POST: create, JSON body, returns HTTP 201 and `{ok:true,id}`.
- PUT: `?id=...`, full editable record replacement, returns HTTP 200 and
  `{ok:true,id}`. This is not a partial patch. Keep the prior stable identifiers,
  include both translations and every desired relationship and optional field.
- Validate and map admin read results to the explicit write schemas; do not send
  database-managed identifiers, timestamps or unrelated fields back as input.
- All calls require an active authenticated admin. For writes, the Origin header
  must exactly match the configured application origin.
- No hard-delete endpoint, public signup, arbitrary settings key, file upload or
  raw HTML input is introduced. Archive content, disable page blocks or change
  an active flag rather than deleting records. Audit events identify the actor
  and changed record without storing private content or credentials.

## Example contracts (synthetic, not academy content)

Create classification records first; retain only their returned IDs.
A stage uses `{"code":"example-stage","nameAr":"مثال","nameEn":"Example","active":true,"sortOrder":0}`.
A grade additionally needs `stageId`. A subject has the same fields as a stage
except sortOrder. Codes are immutable.

A draft course uses:
```json
{
  "status": "DRAFT",
  "sortOrder": 0,
  "translations": {
    "ar": {"slug":"مثال","title":"مثال","description":null},
    "en": {"slug":"example","title":"Example","description":null}
  },
  "price": null,
  "currency": null,
  "showPrice": false,
  "ageMin": null,
  "ageMax": null,
  "subjectIds": [],
  "stageIds": [],
  "gradeIds": [],
  "teacherIds": []
}
```

Both slugs remain stable on update. Publication requires active subject(s) and
stage(s). Each grade must belong to a selected stage. Optional price uses a
decimal string and three-letter currency; showPrice controls public visibility.
Teachers linked at publication must already be published. If a teacher is later
archived, public course projections omit that teacher. Related classification
records cannot be disabled while referenced by published courses.

Teacher translations accept name, specialization, bio, qualifications and
experienceText; non-name fields are optional. Testimonial translations accept
text. Publishing a testimonial requires permissionConfirmed=true. Only the
approved first-name token and approved testimonial text are exposed; the editor
must remove any identifying information from testimonial text before publishing.
Never add fictional reviews or unapproved personal information.

Page blocks use pageKey, blockKey, enabled, sortOrder and ar/en translations
with heading/text. Allowed locations:
home: hero, intro, services, features;
about: intro, vision, mission, goals, features;
courses, teachers, reviews, contact: intro.
These are semantic content slots, not approved visual design.

Contact settings accept academyNameAr/En, optional officialPhone, whatsappPhone
(E.164), email, and hours (ar/en). Create once with POST, then PUT with
id=academy-contact. Settings do not include secrets or WhatsApp templates.
Social records accept platform, url, enabled, sortOrder. Supported platforms
are Facebook, Instagram, TikTok, YouTube, LinkedIn, Telegram and X; only
enabled links with matching HTTPS hosts are exposed. Do not add links the client
has not provided. Missing settings produce null, not fictitious contact details.

## Public API

Base: `/api/public/content/{resource}`. All below are GET only.
Default locale is ar. Use en for English.

- taxonomy: active stages and their active grades, active subjects.
- courses: page, limit, q, stageId, subjectId, gradeId, age; alternatively
  slug for a course detail. A detail result has one item in items.
  Age is an optional visitor search filter, not a stored personal record.
  Courses without an age range do not match an explicit age filter.
- teachers/reviews: locale, page, limit, q.
- pages: locale and pageKey.
- contact: locale; returns contact and enabled social links.

Lists have a limit of 50 and a maximum page of 1000. Taxonomy is bounded to
100 stages, 100 grades per stage and 200 subjects for this academy scope.
The public response excludes drafts, archived content, hidden prices, unapproved
testimonials, internal audit events and credentials. Empty arrays or null are
normal until approved content is entered. No placeholder prices or teachers.

This phase is intentionally uncached/no-store to ensure new changes are visible
without redeploy and no admin response is cached. JSON endpoints carry
X-Robots-Tag: noindex, nofollow. Public HTML pages should use server-rendered
localized content, canonical and hreflang metadata, sitemap and semantic
accessible markup in the UI stage. Alternate course slugs support that work.

## Verification

Run the existing quality gates after extracting:
```powershell
npm run lint
npm run typecheck
npm test
node scripts/db-local.mjs test
npm run build
npm audit
npm audit --omit=dev
```

Integration tests are guarded against non-local database targets. They use
synthetic records, a temporary synthetic admin/session, and targeted cleanup.
No schema migration is necessary for this content increment. The existing CI
test suites discover these files automatically. Verify CI on Linux as well as
local Windows. Do not run synthetic tests against production.

## Deployment and next work

Uses the existing Node runtime, database connection pool and native MariaDB
database. Docker is local/CI only; it is not a production requirement. Actual
Hostinger plan runtime/version, database version, credentials, privileges,
connection limits, production migration procedure, HTTPS and backup/restore
still require verification on the destination. An audit result is not a
guarantee of security.

Next backend increment: registration and inquiries, consent, public abuse
controls, admin lead access/status and personalized manual WhatsApp links.
Follow with media storage/upload (approved assets only; durability across
deployments), admin UI, approved public UI, release SEO/accessibility,
security/performance tests, staging/production deployment, and handover.
Do not publish or invent content before client approval.
