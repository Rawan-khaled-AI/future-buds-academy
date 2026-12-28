# Software Requirements Specification (SRS)

## Future Buds Academy | أكاديمية براعم المستقبل أون لاين

| Document control | Value |
|---|---|
| Version | 1.0 |
| Date | 2026-12-22 |
| Status | Internal requirements baseline — pending client approval of design and remaining decisions |
| Project type | Bilingual informational website and administrative CMS |
| Prepared for | Future Buds Academy |
| Project owner / developer | Rawan Khaled |
| Delivery target | Two weeks, subject to content readiness, approvals and scope confirmation |
| Classification | Private project documentation; not for public distribution |

> This document describes what the first release must do and how it will be accepted. The architecture, physical database schema, UI specifications and deployment runbook will be maintained separately. It does not claim that the client has approved decisions that remain open.

## 1. Purpose and business objectives

The academy provides live online educational support from early foundation and kindergarten through primary, middle, secondary and university education. The website must present its services professionally, help prospective students and parents discover appropriate courses, and generate registration requests and inquiries that academy management can follow up.

Success means:
- A visitor can understand the academy's offering, find an appropriate course and submit a request or initiate direct WhatsApp communication.
- The single authorized administrator can manage published content and process requests without developer intervention for routine updates.
- The bilingual site works reliably on mobile, tablet and desktop, supports light and dark appearance, is readable, accessible and discoverable, and protects private request data.
- Content and registrations survive ordinary application releases. Maintenance and future expansion do not require rewriting the entire system.

This release is an informational and lead-management website, **not** a Learning Management System (LMS).

## 2. Sources, status and revision control

| Source | Scope |
|---|---|
| SRC-01 | Original Basic Package shared with the academy: six public pages, content administration, registration and inquiry management, Arabic, responsive design and basic SEO. |
| SRC-02 | Client questionnaire: academy description, courses, audience, marketing tone, registration and inquiry field preferences, official channels, privacy text, and administrator preferences. |
| SRC-03 | Developer decisions agreed in project discussion: translated English version, logo-derived palette with client review, admin-managed optional content and prices, database-backed requests, personalized click-to-chat messages, no automatic WhatsApp service, single-host preference. |

Requirement IDs are stable; a later revision must retain them or explicitly record superseded requirements. A change to scope, third-party cost, schedule or collection of personal data requires documented approval before implementation. The original package remains the commercial reference; the broader bilingual requirement and any email integration must be commercially acknowledged rather than silently assumed.

## 3. Stakeholders and authorization

| Actor | Responsibilities / permissions |
|---|---|
| Anonymous visitor | View published information, browse courses, switch language, initiate WhatsApp contact and submit registration or inquiry. |
| Parent / guardian | Submit relevant student details and acknowledge the approved privacy notice; be contactable at the supplied WhatsApp number. |
| Adult learner | Submit their own request; no student account or guardian information is required simply because the learner is an adult. |
| Academy administrator | Secure login; manage content, public assets, courses, teachers, reviews, settings, registration requests and inquiries. One administrator at launch. |
| Developer | Implement, test, deploy and maintain under separate authorized access. No public access to administration or private data. |

No public self-registration for administrators. No student accounts or teacher accounts in this release. Theme preferences do not require an account.

## 4. Scope

### 4.1 Included public areas
- Home: academy introduction, key services and courses, benefits, registration and communication calls to action, published teachers and testimonials as available.
- About: academy introduction, vision, mission, goals and advantages.
- Courses: published course list, filtering by subject, education stage and age group, abbreviated descriptions and details where available.
- Teachers: published profiles with images, specialization, qualifications and experience where approved and supplied.
- Reviews & Testimonials: approved testimonial text, first name only when supplied and publication consent exists.
- Contact: academy channels, official phone and WhatsApp, social links and inquiry form; relevant operating hours.
- Registration: general request or request linked to a selected course.
- Privacy policy: accessible in both languages from forms and footer.

Registration and course details may be implemented as routes or integrated views without increasing the commercial page count. Final layouts are subject to client approval.

Both public and administrative interfaces support Light, Dark and System appearance preferences, subject to client approval of both palettes.

### 4.2 Included administration
- Authentication and authorized dashboard.
- Manage displayed course and teacher information; draft/hide/archive content.
- Manage approved public page text, images, reviews, contact information, operating hours and social links.
- View, search, filter, paginate and follow up registration requests and inquiries.
- Maintain reusable WhatsApp message templates and destination number.
- Manage Arabic and English content, with translation initially derived from approved Arabic text.

### 4.3 Explicit exclusions
Student/teacher accounts, lectures or video hosting, scheduling a live lesson in-system, examination systems, payments, subscriptions, mobile application, automated WhatsApp API/bot, marketing automations, and hosting/domain fees. Additional admin roles, advanced analytics and spreadsheet export are not committed deliverables in version 1.0. The site does not itself confirm enrollment or guarantee a trial booking.

## 5. Functional requirements and acceptance criteria

Priority: **M** = must have; **C** = conditional on agreement/provider capability. Features marked M describe the proposed release baseline; content approval is still required.

### 5.1 Public navigation and content

| ID | P | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-PUB-01 | M | Home presents the approved academy message, services, advantages, and registration/contact CTAs. | Approved content appears and both CTAs navigate to valid destinations on all supported viewports. |
| FR-PUB-02 | M | About page presents approved introduction, vision, mission, goals and benefits. | All supplied and approved sections render correctly in each language. |
| FR-PUB-03 | M | Courses lists only published courses with meaningful information. | An administrator can publish a complete course and a visitor can find it; hidden or archived courses are not public. |
| FR-PUB-04 | M | Visitors can filter courses by subject, education stage and age group; basic course search uses the approved title/content. | Matching courses display, combined filters are consistent, clearing filters restores the listing, and no matches shows an appropriate empty state. |
| FR-PUB-05 | M | Course price is optional and visibility is controlled by administration. | If unset or hidden, no price/placeholder appears. An approved visible price includes its configured currency; it is informational only. |
| FR-PUB-06 | M | Teachers page displays only approved/published profiles, including available specialization and relevant experience. | Adding or editing a published profile updates the site; missing optional fields do not display empty labels. |
| FR-PUB-07 | M | Testimonials display approved text and optional approved first name; no unapproved personal photos or identifying details. | Hidden/unapproved reviews are not public. A review without a name does not invent one. |
| FR-PUB-08 | M | Contact information and social links are read from managed settings. | Only valid configured channels appear; initially Facebook and Instagram plus the supplied official telephone/WhatsApp. Missing social accounts do not render icons or fake links. |
| FR-PUB-09 | M | Visitor can change between Arabic and English, with localized routes, UI labels and content. | Switching preserves the equivalent page where available; Arabic is RTL and English LTR; no untranslated UI keys appear. |
| FR-PUB-10 | M | Public page content has a predictable draft/published state and optional sections hide gracefully. | A missing logo image or teacher list never becomes a broken image or dummy public content; required brand assets block final release if absent. |
| FR-PUB-11 | M | Provide an accessible Light / Dark / System appearance selector. | Defaults to the device preference on first visit, allows manual selection, remembers the preference across navigation/reload and works in both Arabic and English without an incorrect-theme flash or layout shift. |

### 5.2 Registration requests

| ID | P | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-REG-01 | M | Accept general registration and course-context registration. | A visitor can open the general form or open it from a course CTA; the latter records the selected published course and its relevant subject context. |
| FR-REG-02 | M | Validate approved registration fields server-side and client-side. | Invalid input is rejected with localized messages; a valid request succeeds. Invalid course references or inconsistent stage/grade choices are rejected. |
| FR-REG-03 | M | Record the request, its creation timestamp, contact details, consent and status in the database. | Each accepted request is stored before showing success and is visible to the administrator, even after refresh or redeploy. |
| FR-REG-04 | M | Show approved confirmation on successful save. | Confirmation says the academy will contact the supplied WhatsApp number to confirm details and arrange the trial lesson. It does not claim an appointment or enrollment is confirmed. |
| FR-REG-05 | M | Prevent accidental duplicate submissions and abuse. | Submitting twice rapidly does not create unintended duplicate records; a failed save never shows success; excessive requests are limited. |
| FR-REG-06 | M | Record the approved privacy notice/consent version and time as appropriate to the parent or adult learner flow. | Consent-required submissions cannot complete without the relevant acknowledgment; no raw request data is exposed to other visitors. |

**Field contract (v1.0, amended 2026-12-28 for required telephone):**

| Field | Rule | Notes |
|---|---|---|
| Student/learner name | Required | Non-empty, reasonable length; Arabic and Latin names supported. |
| Age or age group | Required | Minimum age reflects approved audience; exact representation to finalize in UX. Do not collect date of birth by default. |
| Education stage | Required | Foundation/KG, primary, middle, secondary, university. |
| Grade | Required where applicable | Use approved options for selected stage; define a meaningful university option instead of a fabricated school grade. |
| Guardian name | Optional | For relevant student flows. |
| Guardian or adult learner telephone | Required for new submissions (late developer requirement, 2026-12-28) | International format; may equal the WhatsApp number. Historic records remain unchanged. |
| WhatsApp contact number | Required | International country code and validated format; use for contact, not identity verification. |
| Course context | Recorded when a course CTA is used | General registration does not invent an unspecified subject/course. |
| Privacy acknowledgment | Required where applicable | Different wording for guardian and adult learner is proposed; final copy needs approval. |

Email and governorate/region are explicitly excluded by the questionnaire. Preferred study mode, schedule, free-text notes and a general-form subject selector were not finalized; omit them from the initial form rather than introduce new requirements without approval. If the academy later approves any of these, update the SRS and validation tests. Do not claim a personalized subject when no subject was provided.

### 5.3 Inquiries and WhatsApp

| ID | P | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-INQ-01 | M | Capture name, inquiry topic, message and telephone (required), WhatsApp (optional), without email. | A valid inquiry persists and is visible in the dashboard; missing or invalid telephone is rejected for new requests. |
| FR-INQ-02 | M | Show a localized successful-submission message after persistence. | If the visitor provided WhatsApp, management can follow up; if not, confirmation must not falsely promise individual WhatsApp contact. |
| FR-WA-01 | M | Public WhatsApp CTA opens the academy's configured number with an approved visitor-to-academy prefilled message. | On mobile and desktop with an available WhatsApp client, valid number and encoded text are passed correctly. Visitor manually sends. |
| FR-WA-02 | M | Registration list/details include click-to-chat action with an editable approved template. | Uses saved WhatsApp number, student name, grade and available course/subject. Missing course context uses a generic fallback, never empty tokens or invented data. |
| FR-WA-03 | M | Inquiry contact action uses saved WhatsApp contact where present. | Button is available only when a valid corresponding number exists; no fabricated contact or false delivery status. |
| FR-WA-04 | M | No automated message send or delivery tracking. | Opening a chat does not mark the record as contacted. Administrator marks contact only after actual follow-up. |
| FR-WA-05 | C | Academy may configure its supplied greeting separately in its own WhatsApp Business account. | Academy-to-visitor greeting is not incorrectly placed in the visitor's outgoing message. No WhatsApp API subscription is presumed. |
| FR-NOT-01 | C | Optional email alert to administrator after a new registration, only if account, SMTP/provider capability, destination and commercial scope are confirmed. | Registration succeeds independently of email success. Notification contains minimal data; failures do not lose requests. No paid integration is silently added. |

Use the client's supplied WhatsApp greeting and registration confirmation as copy sources; final exact wording, locale and message templates require approval. The initial contact channel is WhatsApp, not an in-platform chat system.

### 5.4 Administration

| ID | P | Requirement | Acceptance criterion |
|---|---|---|---|
| FR-ADM-01 | M | One authorized administrator can log in and sign out. | Invalid credentials fail safely; unauthenticated dashboard and admin data actions are denied on the server. |
| FR-ADM-02 | M | Dashboard overview presents real registration and inquiry counts and navigation to modules. | Counts derive from stored records rather than placeholder numbers. |
| FR-ADM-03 | M | Manage courses, stages/subjects/age classification and optional price visibility. | Valid changes persist; content can be hidden/archived; historical requests are not broken by course edits. |
| FR-ADM-04 | M | Manage teacher profiles and reviews. | Create, edit, publish/hide and remove unused items safely; approved changes appear publicly. |
| FR-ADM-05 | M | Manage predefined page content blocks in Arabic/English. | Authorized edits update the correct locale; no arbitrary HTML/script injection. This is a structured CMS, not a drag-and-drop page builder. |
| FR-ADM-06 | M | Upload and replace approved public images with safe storage and metadata. | Allowed image passes validation; disallowed/oversized file is rejected; valid asset remains accessible after redeploy. Referenced images cannot be silently deleted. |
| FR-ADM-07 | M | Manage contact channels, social URLs, operating hours and approved WhatsApp templates. | Valid values are saved, invalid/dangerous URLs rejected, and updated public links use current configuration. |
| FR-ADM-08 | M | Browse registration and inquiry records with server-side search, filters and pagination. | Results and counts are correct; filters can be cleared; records are not all downloaded to the browser. |
| FR-ADM-09 | M | View requests and mark new/contacted. | A newly saved record is New; administrator can explicitly mark Contacted. Additional workflow states are not presumed. |
| FR-ADM-10 | M | Manage private records responsibly, including authorized correction/deletion when applicable to the approved policy. | Unauthorized access is denied; intentional deletion has confirmation and does not corrupt related content. Backup retention/deletion semantics are documented. |
| FR-ADM-11 | M | Record significant admin changes using minimal audit metadata. | Changes to status, publish state and sensitive operations record actor, action and timestamp without copying personal details or secrets into logs. |
| FR-ADM-12 | M | Show localized validation, error, loading, success and empty states for all management modules. | Common operations give meaningful feedback and no stale or fabricated success messages. |
| FR-ADM-13 | M | Provide the same Light / Dark / System appearance choices in the authenticated dashboard, respecting the saved device preference. | Dashboard navigation, tables, forms, dialogs and status messages stay readable and usable in both themes. No content setting or user record is changed by a theme toggle. |

## 6. Business rules and data integrity

- A registration is a lead/request, not confirmed enrollment, a lesson booking or a payment.
- Publish only approved public course, teacher and testimonial content. Hide incomplete optional sections.
- Content changes must not require source-code redeployment. Visual structure changes remain developer work unless separately agreed.
- Keep historical requests linked through stable identifiers and preserve relevant labels/snapshots where needed when a course changes. Archive rather than destructively remove referenced courses.
- Use consistent Arabic/English content records. Initial translation is from the approved Arabic source; new content must have valid localized text before both versions are published, or use a deliberate approved reduced-display rule.
- Structured settings store only approved public channels and safe message templates. Template placeholders are allowlisted and escaped/URL-encoded; phone numbers normalize to international format.
- Do not assume free/paid trial or display invented prices. Do not publish unapproved images, testimonials, credentials, or fabricated course details.
- Retain only data necessary for contact and follow-up. Do not place private request data in public page cache, analytics, URLs, screenshots, demo data or repository.

## 7. Non-functional requirements

These are engineering acceptance targets, not claims about already-tested performance.

| ID | Area | Requirement / verification |
|---|---|---|
| NFR-01 | Responsive | Test representative mobile widths (320, 375, 390 px), tablet (768 px), desktop (1280+ px). No unintended horizontal overflow; navigation and forms remain usable. |
| NFR-02 | Accessibility | Semantic HTML, form labels, keyboard interaction, visible focus, accessible errors, sufficient contrast, alternative text, reduced-motion support. Target WCAG 2.2 AA for applicable UI; check automated and manual critical paths. |
| NFR-03 | Performance | Optimize approved images, fonts and client JS; target mobile Lighthouse performance score >= 85 under reproducible test conditions and aim for >= 90; document limitations and actual measurements. Treat field data as separate from lab tests. |
| NFR-04 | Discoverability | Localized titles/descriptions, canonical and language-alternate URLs, sitemap, robots controls, Open Graph, valid structured data when appropriate. Admin and private endpoints are protected and not indexed. |
| NFR-05 | Security | HTTPS, secure/admin session management, least privilege, server-side authorization, input validation, CSRF protections as applicable, upload validation, rate limiting, server-only secrets, dependency review. Test unauthorized reads and writes, not merely hidden buttons. |
| NFR-06 | Data privacy | Restrict request access to authorized administration, record consent appropriately, minimize data, avoid PII in logs and analytics, agree retention/access/deletion instructions with client. Validate approved policy against actual providers and processing; no unverified legal-compliance claim. |
| NFR-07 | Reliability | No success response before committed DB write; handle failures gracefully, keep private data out of public cache, use repeatable migration and rollback/recovery procedures. |
| NFR-08 | Persistence | Registrations, settings, course edits, and uploaded images survive restart/redeploy. Verify persistent media outside release-managed directories, or choose a tested durable alternative within budget. |
| NFR-09 | Scalability | Indexed queries based on use cases, bounded pagination, connection management, localized content caching/invalidation, feature boundaries; no microservices solely for anticipated scale. |
| NFR-10 | Maintainability | TypeScript strict checks, consistent linting, feature-based modules, documented environment variables, reproducible builds, migrations and version control. |
| NFR-11 | Backup & recovery | Confirm plan's actual database and file backup coverage, retention and restore process. Target daily recoverable backups where supported; otherwise agree an affordable schedule. Test restore into an isolated environment and document achievable RPO/RTO before launch. |
| NFR-12 | Observability | Record sanitized operational errors, use uptime/health checks and investigate unsuccessful submissions without logging credentials or student details. |
| NFR-13 | Localization | Arabic RTL and English LTR; correctly formatted numbers, phone values and date/time labels; no mixed-direction clipping or accidental unpublished content. |
| NFR-14 | Environments | Development and preview/test use synthetic data and isolated databases; production has dedicated secrets and data. Release only reviewed versions after passing checks. |
| NFR-15 | Theming | Shared semantic design tokens and accessible contrast in both themes; correct rendering of logos, imagery, focus states, disabled controls, success/error states and data tables. Theme preference is locally persisted without storing personal data, reacts to device changes in System mode and is verified on reload and in both locales. |

## 8. System constraints and preliminary technical direction

The preferred approach is a single modular Next.js application (TypeScript) on Hostinger, with MySQL and Prisma as the proposed persistence layer. It should not require separate paid backend services under the basic budget. Auth and storage implementation details are decided in the System Design Document. Keep application code and production data isolated.

**Hosting validation is a mandatory technical gate, not a completed test:**
1. Verify the selected plan and deployed framework/runtime support.
2. Confirm secure server connection to MySQL, connection limits and migration access.
3. Test persistent media storage and retrieval across deployment and restart. Do not rely on application release directories for uploads.
4. Verify database and media backup/restore and identify operational limits.
5. Check preview deployment, HTTPS, secrets, logs and optional email capability.
6. If a critical test fails, select a simple compatible design/plan before committing to production. No additional subscription without approval.

GitHub private repository and versioned migrations; separate secrets and sample data. No destructive schema reset in production.

## 9. Acceptance testing and delivery

| Test ID | Traces to | Release acceptance |
|---|---|---|
| AT-01 | FR-PUB-01–11 | Public navigation, filter/search, published-only content, optional price and links, language switching and all applicable pages verified. |
| AT-02 | FR-REG-01–06 | General and course-context submissions, validation, consent, duplicate protection, success/failure messages, and precise saved data verified. |
| AT-03 | FR-INQ-01–02 | Inquiry requires a valid telephone; with or without WhatsApp is accepted and safely displayed. |
| AT-04 | FR-WA-01–05 | Visitor and admin chat links correct; custom template values encoded; absent course uses fallback; missing number does not show actionable link; no automatic send. |
| AT-05 | FR-ADM-01–13 | Authorized CRUD, content drafts/publishing, media replacement, request search/pagination, status changes and audit behavior work; unauthorized access denied. |
| AT-06 | NFR-01–05,13,15 | Mobile/desktop browser checks, keyboard/manual accessibility, bilingual light/dark/system appearance, preference persistence and device changes, SEO checks, performance report and security regression. |
| AT-07 | NFR-07–12,14 | Staging deployment, migration rehearsal, restart/redeploy persistence, backup restore, sanitized logs and build checks pass. |
| AT-08 | FR-NOT-01 | If approved, test successful/failed notifications and registration independence without exposing unnecessary data. |
| AT-09 | All | Client reviews real approved content and essential workflows; defects are resolved or disclosed and accepted before release. |

**Definition of Done**
- [ ] All agreed Must requirements and related acceptance tests pass; conditional items are either approved/tested or explicitly excluded.
- [ ] Design, colors, fonts, images and copy accepted by the client before production.
- [ ] No placeholder/test records or secrets in public production.
- [ ] Backup and restore evidence, deploy/redeploy evidence, security review and test report recorded.
- [ ] Client receives administrator access, usage guide, hosting/domain ownership/access arrangements and maintenance instructions.
- [ ] Remaining limitations are documented; commercial changes explicitly approved.

## 10. Remaining inputs and decisions

These are not repeated questions about items already supplied. They are decisions/assets that have not been finalized.

| ID | Item | Interim rule | Gate |
|---|---|---|---|
| O-01 | Logo original file, approved light/dark palettes, fonts and real images | Logo received by developer per discussion, file not yet supplied for technical/design review; no invented brand colors. Both themes require visual review and contrast testing. | UI approval / launch |
| O-02 | Final official English academy name and translated content approval | Use Future Buds Academy internally as working name, not verified official branding; translate approved Arabic copy. | Content approval |
| O-03 | Teacher data and additional approved course/media/testimonial details | CMS supports future updates; hide missing public content, no fictional profiles. | Content approval; not a blocker to technical planning |
| O-04 | Exact age/grade choices and adult-learner consent copy | Follow confirmed required fields; no additional collection until approved. | Form acceptance |
| O-05 | General registration optional/unresolved fields | Omit until agreed. Course CTA carries selected context. | No blocker to baseline |
| O-06 | Exact WhatsApp visitor/admin templates (two directions) | Use separate templates and fallback wording; manual send only. | Integration acceptance |
| O-07 | Inquiry contact requirement | Developer requested mandatory telephone on 2026-12-28; preserve optional WhatsApp, confirm updated scope and privacy wording with client before launch. | Form acceptance |
| O-08 | Email alert delivery and destination | Conditional; no paid service or notification promise before approval. | Optional scope |
| O-09 | Selected Hostinger plan, domain, persistent media, backups | No purchase or production deployment until validated. | Hosting gate |
| O-10 | Bilingual scope acknowledgment and approved privacy/retention policy | English requested and developer intends translation; confirm commercial scope and policy aligned to actual processing. | Commercial / release |

## 11. Change control and sign-off

1. Record proposed change with requirement ID, source, reason, priority and expected impact on schedule, costs, data and tests.
2. Obtain explicit approval before implementing a scope or data-collection change.
3. Update this SRS, architecture and tests as appropriate; commit revision to version control.
4. Confirm remaining decisions and acceptance evidence before launch.

| Approval | Status |
|---|---|
| Developer baseline review | Prepared for review |
| Client scope confirmation (including bilingual) | Pending written acknowledgment |
| UI/UX and content approval | Pending |
| Production acceptance | Pending testing and client review |

### Revision history
| Version | Date | Description |
|---|---|---|
| 1.0 | 2026-12-22 | Initial baseline derived from Basic Package, client questionnaire and subsequent developer decisions. No production testing or client sign-off claimed. Pre-commit amendment: Light/Dark/System themes for public and administrative interfaces, with persistence and accessibility acceptance checks. |
