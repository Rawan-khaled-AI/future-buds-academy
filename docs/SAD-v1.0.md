# System Architecture Document (SAD)

## Future Buds Academy | أكاديمية براعم المستقبل أون لاين

| Document control | Value |
|---|---|
| Version | 1.0 |
| Date | 2026-12-22 |
| Status | Proposed architecture baseline; hosting validation pending |
| Owner | Rawan Khaled |
| Requirements baseline | docs/SRS-v1.0.md (including Light / Dark / System) |
| Release | V1 — informational site, structured CMS and lead management |
| Repository | Private |
| Classification | Internal project documentation |

This document defines the technical structure and constraints for the SRS. It does not assert that the application, database, client design or hosting configuration has been implemented or tested. The physical ERD, field constraints, ADRs, detailed test cases and release runbook are separate deliverables.

## 1. Architectural drivers

| Driver | Design implication |
|---|---|
| Small client budget and two-week target | One deployable application and managed database; no unnecessary distributed systems or paid services. |
| Parent/student registration and inquiry data | Strict server-side access control; minimal data collection; reliable writes and protected backups. |
| One administrator, editable content | Structured CMS with explicit publishing and safe media management. |
| Arabic and English; light/dark/system | Localized routes, content and semantic design tokens; accessible UI in both directions and themes. |
| Future growth | Feature boundaries, relational schema, bounded queries, portable storage adapter and reviewed migrations. |
| Client approves design/assets | Architecture can proceed independently; visual design and production copy wait for approval. |
| Hostinger target | Verify runtime, MySQL, media persistence, limits, recovery and optional email before selecting the plan. |

Release 1 is not an LMS. Student accounts, lectures, exam engine, payments, mobile app, automated WhatsApp API, multi-tenant hosting and advanced admin roles are excluded.

## 2. Architectural style and stack

Use a **modular monolith**: one Next.js application with internally isolated features. Public site, admin UI and server endpoints run under the same origin. The browser never connects directly to MySQL. A production database is separate from application release files. Use relational persistence for content, lead records, settings and media metadata.

| Technology | Responsibility |
|---|---|
| Next.js App Router + TypeScript | Rendering, routing, server actions/route handlers and application code. |
| Tailwind CSS and semantic CSS variables | Responsive layout, reusable theme tokens, RTL/LTR support. |
| shadcn/ui | Selected accessible primitives, primarily in admin; customize appearance. |
| next-intl | Localized routing, interface messages and formatting. |
| Custom Theme Provider | SSR-compatible light, dark, and system themes with persisted preferences and system preference synchronization. |
| Zod + React Hook Form | Server validation contracts and client form UX; server remains authoritative. |
| MySQL + Prisma | Relational model and typed data access; validate actual server flavor/version and ORM compatibility. |
| Auth.js or compatible supported auth library | Admin session management; no public sign-up. |
| Vitest + Playwright | Unit/integration and browser acceptance checks. |
| GitHub Actions | Lint, types, tests and build checks before approved releases. |
| Hostinger | Intended Node.js deployment and MySQL; persistent media capability remains a gate. |

Pin stable mutually compatible versions after runtime verification. Commit a lockfile; use a single package manager and Node version. Do not introduce external databases, Redis, queues, Docker in production or independent microservices for V1. Local containerized MySQL is optional for reproducibility and does not imply production Docker support.

### 2.1 High-level deployment diagram

```mermaid
flowchart TD
  V[Visitors / Parents / Learners] -->|HTTPS| APP[Next.js application on Hostinger]
  A[Authorized administrator] -->|HTTPS| APP
  APP --> PUB[Public rendering and forms]
  APP --> ADM[Protected admin UI]
  PUB --> SVC[Feature services and validation]
  ADM --> AUTH[Session and authorization]
  AUTH --> SVC
  SVC --> DAL[Server-only data access]
  DAL --> DB[(MySQL)]
  SVC --> MEDIA[Media storage adapter]
  MEDIA --> STORE[(Verified durable media)]
  SVC -. Optional approved notification .-> EMAIL[SMTP / email provider]
  V -. Visitor manually sends .-> WA[WhatsApp]
  A -. Admin manually sends .-> WA
  DB --> BACKUP[Protected backup and recovery]
  STORE --> BACKUP
```

WhatsApp is an external user-initiated link, not a server messaging service. Email is conditional per FR-NOT-01. Optional providers are not needed to receive and manage registrations.

## 3. Application boundaries and structure

```text
future-buds-academy/
  src/
    app/
      [locale]/
        (public)/
          page.tsx
          about/
          courses/
          teachers/
          reviews/
          contact/
          register/
          privacy/
        (management)/
          admin/
            login/
            (protected)/
              page.tsx
              courses/
              teachers/
              registrations/
              inquiries/
              testimonials/
              content/
              media/
              settings/
      api/
        auth/
        registrations/
        inquiries/
        media/
        health/
      sitemap.ts
      robots.ts
    features/
      auth/
      courses/
      teachers/
      registrations/
      inquiries/
      testimonials/
      content/
      media/
      settings/
    components/
      ui/
      layout/
      shared/
    server/
      db/
      auth/
      security/
      storage/
    i18n/
    lib/
    config/
  messages/
    ar.json
    en.json
  prisma/
    schema.prisma
    migrations/
    seed.ts
  tests/
    unit/
    integration/
    e2e/
  docs/
    SRS-v1.0.md
    SAD-v1.0.md
    adr/
  .github/workflows/
  .env.example
  .gitignore
  .gitattributes
  README.md
```

This is a target layout, not a commitment to create empty folders or boilerplate. The exact auth endpoint and locale routing follow the chosen library. Route groups do not add URL segments; admin login and protected pages deliberately use different layouts.

### 3.1 Dependency rules

- Route/page components orchestrate request and rendering; keep business rules out of UI.
- A feature owns its schemas, service operations, queries and UI when appropriate.
- Server actions/route handlers call feature services directly (no internal HTTP round trip from a server component to its own API).
- Services validate, authorize, implement business rules and call restricted data-access functions. Database client is server-only.
- Data queries return explicit selected fields/DTOs; no private database entities serialized accidentally to the browser.
- Shared components remain domain-neutral; no imports from unrelated feature internals. Use small explicit feature interfaces rather than a generic service/repository layer for every table.
- Cross-feature operations are explicit (e.g., published course lookup when creating a registration). No circular imports.
- User-facing errors use safe error codes mapped to localized labels; internal diagnostic details remain private.

### 3.2 Responsibility boundaries

| Module | Owns | Collaborates with |
|---|---|---|
| Auth | Admin account access, sessions, authorization | Every protected operation |
| Courses | Course listings, classification, localization, pricing, publishing | Teachers, media, registrations |
| Teachers | Teacher profiles and visibility | Courses, media |
| Registrations | Form contract, lead creation, contact status, saved course context | Courses, settings, auth |
| Inquiries | Inquiry validation, persistence, follow-up | Settings, auth |
| Testimonials | Approved review text and publication | Media only if approved later |
| Content | Structured bilingual page blocks and publishing | Media, settings |
| Media | Upload validation, stored identifiers, metadata, safe deletion | Public content features |
| Settings | Academy info, channels, social URLs, operating hours, templates | Public site and lead follow-up |
| Shared security/operations | Rate limiting, safe errors, audit events, health checks | Features via explicit helpers |

Avoid a generic "everything" API or arbitrary HTML editor.

## 4. Public rendering, routing and localization

Canonical public route plan (replace :locale with ar or en):
- /:locale — home
- /:locale/about
- /:locale/courses and optionally /:locale/courses/:slug if approved layout warrants details
- /:locale/teachers
- /:locale/reviews
- /:locale/contact
- /:locale/register (optional published course context)
- /:locale/privacy
- /:locale/admin/login and protected /:locale/admin subroutes

Default language Arabic. Use one canonical language URL per page, explicit language switch, valid localized metadata, language alternates, sitemap and direction. No admin entries in sitemap. Unknown slugs and unpublished content return appropriate 404 rather than leaking drafts.

Separate static interface translations (messages/ar.json, messages/en.json) from editable bilingual database content. Store localized content against stable entity IDs; publish rules prevent broken or visibly mixed-language pages. Use CSS logical properties, correct html lang/dir, and LTR handling for telephone numbers where needed. Translate initial approved Arabic copy; client approves final text. Do not translate content at request time using an external service.

### 4.1 Theme architecture

Light / Dark / System apply to public and admin interfaces. Semantic CSS variables define background, surface, text, border, accent, focus and status colors. Device preference applies initially; explicit user selection persists locally. Theme provider initializes before paint using a framework-compatible approach; prevent hydration mismatch without masking meaningful errors. System mode tracks device changes. No theme-specific duplication of pages or database rows. Maintain consistent logo visibility, image treatment and accessible contrast. Final palettes require the logo and client approval.

### 4.2 Rendering and caching

- Prefer Server Components for public content; use Client Components for filters, forms, accessible interactions and theme controls only.
- Cache eligible published public reads with explicit tags/paths and invalidation after successful CMS mutations. Define exact caching APIs based on the pinned Next.js version; use uncached reads initially where simpler and correct.
- Admin data, private request records, authenticated pages and mutation results are dynamic and must not enter shared/public caches.
- Paginate database lists; use only necessary fields; do not apply client-side filtering to an unbounded dataset.
- Optimize image dimensions/formats, fonts and animation. Use approved images only, avoid heavy media and unnecessary client bundles.

## 5. Data architecture

Logical entities (physical types, primary/foreign keys, constraints, cardinalities and indexes are documented in the upcoming ERD).

| Entity group | Design intent |
|---|---|
| AdminUser / session records | One authorized launch admin, unique identity and secure credential/session lifecycle. No public sign-up. |
| Course / CourseTranslation | Stable ID, status, optional price and currency with visibility, localized labels/descriptions. |
| Subject / EducationStage / Grade | Normalized classification. Grade belongs to stage; course relationships accommodate multiple approved stages/subjects when necessary. |
| Teacher / TeacherTranslation / course association | Approved biographies, optional details and safe links to courses. |
| Registration | Required and optional SRS fields, selected course context (nullable), persisted label snapshot when available, consent metadata, status, timestamps. |
| Inquiry | Name, topic, message, optional contacts, status, timestamps. |
| Testimonial / translation | Approved text, optional permitted first name and publication state. |
| PageContent / localization | Allowlisted section keys, structured content, publication state or controlled editing. |
| Media | Unique opaque key, MIME type, byte size, dimensions, storage location and reference management. |
| SiteSetting / SocialLink / MessageTemplate | Validated settings, URLs, operating hours and localized templates. |
| AuditEvent | Minimal actor, action, entity reference, timestamp; no personal message body or raw registration data. |

Use database referential integrity, consistent timestamp semantics (store UTC; display localized), utf8mb4 for Arabic, bounded lengths and unique slug constraints scoped to locale as required. Money uses fixed-precision decimal or integer minor units, not floating point. Avoid EAV-style generic data storage for core business records.

Historical lead records must survive course renaming or archive. Archive or restrict deletion of referenced content; use a snapshot when necessary for accurate follow-up. Index based on actual query patterns (e.g., lead status + creation time, course publication + classification, lookup by stable slug). Phone numbers normalized to an international format, not numeric DB columns. Do not enforce unique phone numbers across registrations: one parent may submit for multiple children.

Connection management: one reusable server-side Prisma client per process where supported, bounded connection pool based on plan limits; no DB client in browser bundles. Keep admin and app secrets separate where hosting permits. Only migrations may change schema. Do not run schema reset, dev migrations or destructive seed scripts against production.

## 6. Request and integration contracts

### 6.1 Registration

```mermaid
sequenceDiagram
  actor V as Visitor
  participant H as Registration handler
  participant S as Registration service
  participant D as MySQL
  V->>H: Submit approved fields + request token
  H->>H: Rate limit and validate
  H->>S: Validated input
  S->>D: Validate course/context and persist transaction
  D-->>S: Committed record or duplicate result
  S-->>H: Minimal success reference
  H-->>V: Localized confirmation
  Note over S,D: Failure never returns success
```

- General registration saves no invented course; selected-course CTA provides verified published course ID. Preserve course/subject context for follow-up.
- Validate stage and grade relationship, required name, age/age group and WhatsApp contact, approved consent wording, and optional guardian fields. Omit unspecified additional fields; exact adult/grade choices await approval.
- Use a generated per-form submission ID plus a unique constraint to stop retries creating accidental duplicates. Repeat submissions with genuinely new IDs remain possible.
- Size-limit requests, throttle abusive traffic and provide safe localized messages. Prefer DB-backed or host-verified rate limiting so restart does not bypass controls; do not depend solely on memory. Choose retention for transient rate-limit metadata; minimize identifiers.
- Save before confirmation. If conditional administrator email is later approved, notification failure must not roll back the accepted lead. No email address collected from students.

### 6.2 Inquiry

Same validation, rate limiting and persistence pattern. Respect the SRS: telephone and WhatsApp remain optional. If neither is present, accept according to approved contract but do not promise WhatsApp follow-up. Display contact action only with a valid number. No silent introduction of required fields.

### 6.3 WhatsApp

Use an approved number and encoded prefilled message to create a click-to-chat link. Separate visitor-to-academy and admin-to-lead templates, with allowed placeholders only. For admin follow-up inject the saved student name, grade and subject/course context; use a generic fallback when course is absent. Validate destination and encode text; do not place unneeded PII in URLs, logs or monitoring. The user's WhatsApp client receives the prefilled text only when the user invokes the link. The admin/visitor manually sends it.

Opening a chat is not a delivery receipt. Only an explicit administrator action marks a request Contacted. Academy greeting belongs in its WhatsApp Business settings, not in the visitor's outgoing voice. No WhatsApp API, chatbot, polling or auto-send is included.

### 6.4 Proposed endpoint boundaries

| Interface | Access | Responsibility |
|---|---|---|
| POST /api/registrations | Public, throttled | Validate and persist registration. Minimal response. |
| POST /api/inquiries | Public, throttled | Validate and persist inquiry. Minimal response. |
| Auth library endpoint(s) | Controlled | Admin login/logout and sessions with safe auth library defaults/configuration. |
| Admin server actions | Authenticated and authorized per operation | Content and record mutations; validation, audit and cache invalidation. |
| Admin server-rendered reads | Authenticated and authorized | Paginated private data and authorized content. |
| GET /api/media/:key (if needed) | Public approved media only | Safely deliver eligible image by opaque key, correct response headers. |
| GET /api/health | Minimal diagnostic exposure | Liveness without environment or credential details; deeper checks private. |

Endpoint paths are proposals; final request/response schemas and error mapping follow in implementation contracts. Use suitable HTTP statuses (400/422 validation, 401/403 unauthorized, 404 unknown/unpublished, 429 throttled, 5xx generic server failure). Server actions enforce equivalent access and validation. No unauthenticated listing of leads.

## 7. Media persistence and hosting decision gate

Hostinger documents release-managed deployment folders. Do not store admin uploads inside hbuilds, public_html, .next, source repo or another path replaced by deploy.

Introduce a small MediaStorage interface: put, get/resolve, delete. Store metadata and reference key in MySQL. Use a verified persistent non-release-managed filesystem directory on the selected plan **only if** it is writable/readable, safely served, backed up and survives restart/redeploy. Do not assume this directory exists on every plan.

Upload flow: authenticated authorized admin → validate allowed raster file type, signature/decode and size/dimensions → generate opaque filename → store safely → persist metadata/link → invalidate public caches. Disallow executable files and unsanitized SVG; approved static logo SVG can be reviewed and bundled separately. No arbitrary client-selected filesystem paths. Remove unused asset only after checking references; handle partial failure with cleanup and documented orphan recovery. Reject unapproved video uploads; V1 is not a video platform.

If no persistent path passes the gate, evaluate a bounded MySQL BLOB approach for small optimized public images only if database limits, throughput, backups and restore are proven acceptable, or select another compatible low-cost design/provider after approval. Do not quietly add a paid storage service or risky filesystem workaround. If no reliable low-cost media solution is validated, pause implementation of upload-dependent production functionality until resolved.

## 8. Security and privacy design

| Surface | Control |
|---|---|
| Login | One provisioned admin, no self-registration; password hashing via a maintained library, strong unique credentials, throttled attempts, safe messages, secure recovery procedure. |
| Sessions | HTTPS, Secure/HttpOnly cookies and appropriate SameSite settings; expiration/revocation; protect state-changing requests against CSRF where applicable. |
| Authorization | Deny by default; verify at every admin read/write and sensitive data-access boundary. Route guards alone are insufficient. |
| Public forms | Zod server schema, length limits, normalized phones, referential validation, request deduplication, anti-abuse throttling. |
| Injection | Parameterized ORM operations, escape rendered text, allowlist navigation URLs, avoid arbitrary raw HTML and unsafe raw queries. |
| Upload | Server validation, safe keys, image decoding/type checks, quotas and no script execution. |
| Secrets | Server runtime environment variables; no database URL or auth secrets in NEXT_PUBLIC_* variables, repo, screenshots or logs. |
| Data exposure | Explicit DTOs, never cache private data publicly; no personal data in analytics or demo/test records. |
| Browser protection | Test content-security policy appropriate for actual assets, HSTS when HTTPS is stable, nosniff, frame restrictions and sensible referrer policy. |
| Audit | Minimal operation metadata for significant changes. Avoid storing private data in diagnostic logs. |
| Dependencies | Pin versions and lockfile, review alerts, patch using tested releases. |
| Operational access | Client owns account/domain; developer authorized access only. Use MFA for hosting/GitHub accounts where supported. |

Privacy copy must match actual processing and the academy's approved retention/correction/deletion procedures. Do not claim legal compliance without separate verification. Use synthetic records in staging and portfolio. Never publish real children/parent contact details, private screenshots or production credentials.

## 9. Environment and release architecture

| Environment | Database | Media | Access |
|---|---|---|---|
| Local development | Isolated local test DB | Local test directory | Developer |
| Preview/staging | Isolated non-production DB | Separate test assets | Restricted; synthetic data; no indexing |
| Production | Dedicated Hostinger MySQL | Verified durable media | Public site and authorized admin |

Preview may use a plan-supported subdomain/site or local protected preview if budget prevents separate hosting; never reuse production data/secrets for tests. Determine availability before promising a hosted staging URL.

Proposed configuration contract (.env.example uses empty/example non-secret values only):
- DATABASE_URL
- AUTH_SECRET (confirm exact library variable name)
- APP_BASE_URL
- MEDIA_STORAGE_DRIVER
- MEDIA_STORAGE_ROOT (only if verified filesystem adapter)
- Optional email settings only after FR-NOT-01 agreement.

Do not put external credentials into client environment variables. Validate required settings on server startup with safe diagnostics.

### 9.1 Git and quality gates

- main is the stable approved release branch; develop substantial features on short-lived feature branches.
- Commit focused changes, track docs and migrations, use lockfile and conventionally named commits.
- Add .gitattributes with predictable line endings (LF for source/Markdown as a proposed repository convention) during setup. Existing Windows LF/CRLF warning is not a failed commit.
- Pull request checks: dependency install using lockfile, lint, TypeScript typecheck, unit/integration tests, production build, selected Playwright flows.
- Production deployment from reviewed release commit/tag only. Disable automatic production publishing on unrelated branch pushes if supported.
- Use environment-specific configuration, reviewed migrations with backup, verify app and critical flows after deployment.
- Keep last known-good release. Application rollback does not automatically roll back DB schema. Prefer backward-compatible migrations and roll-forward fixes; restore from backup only when assessed and authorized.

### 9.2 Deployment proof of concept (blocking technical gate)

Use a disposable prototype and synthetic data, not the production application or database.

| Test | Evidence / pass condition |
|---|---|
| H-01 | Confirm selected plan supports pinned Node/Next and resource limits; HTTPS deployment succeeds. |
| H-02 | MySQL connection from deployed server; insert/read survives restart; verify server version and connection limit. |
| H-03 | Run a harmless reviewed migration using chosen ORM release and supported execution path; no reset. |
| H-04 | Upload allowed test image to durable location; record checksum; redeploy AND restart; bytes and URL remain valid. |
| H-05 | Modify course/test registration; deploy a new code revision; records remain and app functions. |
| H-06 | Back up database and media; restore to isolated target and verify representative records and checksums. |
| H-07 | Verify runtime secret configuration, log access, health response, error handling and access restrictions. |
| H-08 | Check staging/preview availability and conditional email provider/path if required; verify actual fees and limits. |

Record date, plan, exact versions, result, logs without secrets and limitations. Do not mark hosting approved until required persistence and recovery gates pass. Optional email does not block core launch if explicitly removed/deferred.

## 10. Scalability and performance

- Optimize for small commercial traffic initially. Choose indexes and pagination based on measurements; limit search query lengths and per-page sizes.
- Cache published content with invalidation; do not cache requests or admin personal data.
- Keep assets optimized and use an independent storage interface for future migration to object storage if traffic/budget warrants.
- Bound DB connections, response payloads, file size and concurrent heavy work. No long-running workers necessary for V1.
- Add modules or change hosting only when measured latency, CPU, memory, DB connection pressure, disk or backup limits justify it. A monolith can scale vertically without rewriting every module.
- Establish reproducible baseline Lighthouse and load-smoke checks in a representative environment. Report actual values; SRS targets are not guaranteed before tests.

## 11. Testing and observability strategy

| Layer | Coverage |
|---|---|
| Unit | Validation, phone normalization, grade rules, template rendering/fallback, allowed URLs, permission predicates. |
| Integration | Real isolated MySQL, transaction behavior, unique request token, course archive/history, forbidden reads/writes, cache invalidation, media lifecycle. |
| E2E | Both locales/themes, course browsing/filtering, registration and inquiry success/error, admin login and management, WhatsApp links, responsive and accessibility flows. |
| Deployment | H-01–H-08; no data/media loss across deploy; restore runbook test. |
| Client acceptance | Approved content/design, actual manual lead follow-up, admin content editing, no placeholder content. |

Operational logs include sanitized error code, operation name, correlation ID and timestamp; no passwords, full phone numbers, student names, secrets or request bodies. Record availability, failed writes and deploy/backup incidents. Confirm actual alerting capability on selected plan; do not invent an SLA.

## 12. Traceability, risks and decision records

| SRS requirements | Architecture coverage |
|---|---|
| FR-PUB-01–11 | Sections 3–5, 7, 10 |
| FR-REG-01–06 | Sections 5, 6.1, 8 |
| FR-INQ-01–02 / FR-WA-01–05 / FR-NOT-01 | Sections 6.2–6.4, 9 |
| FR-ADM-01–13 | Sections 3–8 |
| NFR-01–15 | Sections 4, 7–11 |

| Risk | Mitigation / gate |
|---|---|
| Shared hosting doesn't provide durable writable uploads | H-04/H-06; choose proven adapter or approved alternative before implementation. |
| Unsupported Node/ORM/MySQL combination | H-01–H-03; pin compatible stack and document real versions. |
| Loss of production data | Isolated environments, reviewed migrations, backup/restore rehearsal and test deploy. |
| Minor-related personal data leakage | Minimize collection, server authorization, no PII logs or analytics, approved policy. |
| Unresolved fields or extra automation | Follow SRS; omit unspecified fields; no auto-message; email conditional. |
| Late client design/content approval | No invented assets or text; approve design before final UI and publish only approved content. |
| Two-week delivery compressed | Prioritize mandatory vertical slices and acceptance tests; disclose schedule impact, defer optional features. |

Proposed ADRs to record:
- ADR-001 — Modular monolith vs distributed architecture.
- ADR-002 — MySQL and Prisma compatibility, migration approach.
- ADR-003 — Media persistence (pending hosting gate).
- ADR-004 — Admin auth and private-data authorization.
- ADR-005 — Bilingual routing and theme system.
- ADR-006 — Manual WhatsApp click-to-chat and conditional email.
- ADR-007 — Environment isolation, reviewed release and recovery.

## 13. Readiness and sign-off

| Gate | Status |
|---|---|
| SRS committed | Completed per developer's successful Git output (commit 2979eb4). |
| Architecture baseline | Prepared; pending developer review. |
| Detailed database ERD / ADRs | Next deliverables. |
| Hosting compatibility, persistence and restore | Not yet tested. |
| Final brand assets / visual approval | Pending. |
| Implementation / QA / production release | Not started. |

No code should be deployed to production until applicable gates are met. This SAD intentionally separates requirements from implementation decisions, avoids unapproved services, and provides a path to scale based on measured need.

### References (official technical documentation)
- Hostinger: [Node.js application deployment](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
- Hostinger: [MySQL connection for Node.js](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/)
- Next.js: [Authentication guide](https://nextjs.org/docs/app/guides/authentication)
- Prisma ORM v7: [Production migration deployment](https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate) — example stable-major workflow, actual major version to be selected after H-01–H-03.
- Google Search Central: [Localized page versions](https://developers.google.com/search/docs/specialty/international/localized-versions)

### Revision history
| Version | Date | Description |
|---|---|---|
| 1.0 | 2026-12-22 | Initial architecture baseline aligned with SRS v1.0, including theme, manual WhatsApp and production gates. |
