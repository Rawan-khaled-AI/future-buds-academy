# Registration, inquiries and WhatsApp services

## Scope and prerequisites

This increment builds on the already committed content services, MariaDB schema,
Prisma client, existing Better Auth guard, APP_BASE_URL and AUTH_RATE_LIMIT_SECRET.
No new database tables, migrations, npm dependencies, external service, or Docker
production dependency. No personal information or client content is seeded.

The API is not the final UI. Approved Arabic and English texts, privacy policy
(with guardian acknowledgment and adult acknowledgment if approved), official
contact number and WhatsApp templates must be entered before launch. A fresh
database returns null for the published policy/link and rejects submissions
until a privacy version is published. This is intentional fail-closed behavior.
Confirm the privacy notice accurately describes Hostinger, WhatsApp handoff,
retention and data requests. This is not a legal-compliance certification.

## Public routes

Base: /api/public/requests/{resource}. GET for privacy/whatsapp; POST JSON for
registrations/inquiries. Same-origin POST is required (Origin exactly matches
APP_BASE_URL); the browser sets this automatically. No public read or status
endpoint for submitted records. Successful response is HTTP 200 {"ok":true},
also for retry with the same opaque requestToken. No PII or database ID exposed.

### GET privacy?locale=ar

Returns {"policy":null} until publication, otherwise version, locale,
policyText, guardianConsentText and nullable adultConsentText. UI displays
approved notice and appropriate consent text, unselected by default.
Use the returned version in registration. If it changes HTTP 409 requires
reloading and showing new text and collecting fresh consent before retrying.

### POST registrations

Example shape (synthetic only; IDs must refer to real active records):
```json
{
  "requestToken": "bdc817c3-7899-4e73-82b7-a9f492e9e501",
  "locale": "ar",
  "studentName": "Example",
  "ageYears": 10,
  "stageId": "active-stage-id",
  "gradeId": "active-grade-id",
  "guardianName": null,
  "guardianPhone": "+201000000000",
  "whatsappPhone": "+201000000000",
  "notes": null,
  "courseId": null,
  "consentVersion": "approved-version",
  "consentActor": "GUARDIAN",
  "consentAccepted": true
}
```
Required student name, exactly one of ageYears (integer 4–120) or ageGroup
(provisional values 4-6, 7-11, 12-14, 15-17, 18+), active stage, active
grade if stage has active grades, guardian/adult learner telephone and WhatsApp
contact number; guardian name and notes optional (notes max 1000). Both
contact numbers may be identical when the telephone is registered on WhatsApp. Age-group boundary choice is an implementation default,
not approved final UI; using exact age alone avoids arbitrary labels.
Adults may self-consent only if age >=18 or 18+ and approved adult text exists.
No date of birth, email, region, arbitrary subject, study mode or schedule.
A selected course must be published and match stage, grade restrictions and
known age range. Course/general requests share the form; general request
stores no invented subject/course. Server derives historical localized labels
from verified database records; no client-provided snapshots. Multi-subject
snapshots are bounded to the existing column. Consent time is server-set.
The system does not guarantee a confirmed class booking.

### POST inquiries

Required requestToken (UUID), locale, name, topic, message (max 4000), and
phone in international format. whatsappPhone remains optional and is not
inferred from the telephone. No email, no student account. Show the approved privacy notice before
submitting; inquiry schema does not store a registration consent record.
Confirmation after save must not promise a WhatsApp reply if no WhatsApp
number was supplied. No automatic email notification is implemented (not
included in current agreement).

### Retry and rate limits

Generate a cryptographically random UUID per intended submission (browser
crypto.randomUUID on HTTPS/localhost), reuse across retries, don't place token
or personal information in URL, don't generate a new token on timeout.
Unique database key prevents repeat inserts, including concurrency. Same token
means same logical submission: never reuse it for changed form data. A new
intentional request requires a new token. Don't persist PII in localStorage.
The public API provides no way to read an existing submission with a token.
On 409 after validation, refresh policy/content and let visitor review.

Database-based fixed windows: shared 60 valid attempts/minute per kind, then
5 attempts/10 minutes per supplied phone (WhatsApp first), HMAC key from
existing secret, no raw IP or phone in limiter. No trust in arbitrary proxy
headers; no per-IP guarantee. These conservative limits can be tuned after
observing traffic; a malicious caller can exhaust shared allowance. Bound
counter size, delete expired rows on new window, return 429 with Retry-After
600. Not a complete bot/DDoS defense; add provider-level abuse measures if
needed. No new Redis or paid provider.

## Admin API

Base /api/admin/requests/{resource}. All reads and writes require active
admin session; all POSTs require exact same origin. Private responses are
no-store/noindex/no-referrer. Search via POST body (never put names or phones
in URL). Always escape text in UI; do not use dangerouslySetInnerHTML.

- GET registrations/inquiries: first page, up to 20.
- GET registrations/inquiries?id=...: authorized detail, 404 if absent.
- POST registrations/inquiries: JSON action.
  - {"action":"search","page":1,"limit":20,"q":"","status":"NEW"}
    (status optional, registration can also filter stageId; limit max 50).
  - {"action":"status","id":"...","status":"CONTACTED"} or NEW.
  - {"action":"whatsapp","id":"..."} => {"url":null} or wa.me link.
    No status change, send or delivery claim. Admin marks CONTACTED manually.
  - {"action":"correct","id":"...","studentName":"...","whatsappPhone":"+...",
     "guardianName":null,"guardianPhone":null,"notes":null} for registration.
    Inquiry correction takes name, optional phone and whatsappPhone.
    Full editable contact-field replacement; omission clears nullable fields.
    Historical consent/context preserved. For other correction/withdrawal,
    use approved administrative privacy process; don't rewrite consent history.
  - {"action":"delete","id":"...","confirmed":true} permanently deletes the
    private request from live database. UI must present explicit confirmation.
    Audit record stores action, actor and ID only, not personal payload.
    Backup copies may persist until agreed expiry. Retention schedule and
    restore/deletion procedure must be agreed before production.
- GET overview => actual registration/inquiry and NEW counts.
- GET templates => all six maximum locale/purpose combinations.
- POST templates => upsert {purpose,locale,content} (max 1200 chars).
  PUBLIC_CONTACT: no placeholders; visitor-to-academy only.
  REGISTRATION_FOLLOWUP: {studentName}, {grade}, {subject}, {course}, {stage}.
  INQUIRY_FOLLOWUP: {name}, {topic}.
  Unknown/bracket-invalid placeholders rejected. Missing context uses neutral
  localized “not specified yet” wording (review in client copy approval).
  Template changes are audited; no automatic messages.
- GET privacy => latest versions (up to 50 localized rows).
- POST privacy => {"version":"v1","approved":true,"translations":{
    "ar":{"policyText":"...","guardianConsentText":"...","adultConsentText":null},
    "en":{"policyText":"...","guardianConsentText":"...","adultConsentText":null}
  }}. Publishes both translations transactionally; immutable version,
  unique version/locale. New approval creates new version, never edits old.
  Synthetic placeholders are NOT suitable for real publication.

### Public WhatsApp

GET /api/public/requests/whatsapp?locale=ar returns URL only when configured
public contact number and locale-specific visitor-to-academy template exist.
No contact in DB until approved setting. Client supplied academy-to-visitor
greeting belongs in WhatsApp Business greeting settings (optional separate
manual action), not visitor's outgoing text. No WhatsApp API or bot.
Admin follow-up uses saved destination number and approved message, browser
opens WhatsApp with prefilled text. User presses Send. Do not auto-open on page
load or put PII in analytics. A phone number in an inquiry is not assumed to
be WhatsApp unless the corresponding field is supplied. UI hide unavailable
actions, use rel=noopener noreferrer for external links.

## Verification

Run lint, typecheck, npm test, local-only database integration tests, build,
npm audit and npm audit --omit=dev. The existing CI already discovers tests.
Integration exercises real authenticated requests, consent version, active grade,
historical snapshots, deduplication, admin status/audit, optional inquiry
contact, deletion and rate limits. Synthetic records only; tested fixture
creates temporary published policy in disposable LOCAL database and deletes
only its own records afterward. Never run against production.
No actual WhatsApp send, personal data, or external request is performed.

Public smoke checks on localhost:
- GET /api/public/requests/privacy?locale=ar -> policy:null on fresh DB.
- GET /api/public/requests/whatsapp?locale=ar -> url:null if not configured.
- Anonymous GET /api/admin/requests/registrations -> 401.
- GET /api/public/requests/registrations -> 404.
- No schema migration/credentials change is needed.

## Hosting and release

Keep current Node.js runtime, MariaDB, connection pool and single deployment.
Production environment must have actual DB credentials, existing auth secrets,
correct canonical HTTPS APP_BASE_URL and support required transaction/SQL
operations. No DB or trusted proxy assumptions beyond existing configuration.
Verify on chosen Hostinger plan; backups/restore, privilege boundaries, provider
resource limits, rate limit tuning and retention need release testing.
Next step: media uploads/durability, then admin UI and client-approved public UI.
SEO, accessibility, security/performance testing and delivery remain ongoing.

## Telephone requirement amendment (2026-12-28)

The project developer requested a mandatory phone number in both public forms before release. The browser and API require an internationally formatted contact phone for all new registrations and inquiries. WhatsApp remains required for registrations, optional for inquiries. Missing contact phones are rejected before a database write. Existing nullable database columns and admin correction contracts remain unchanged to preserve historical data. No migration or backfill. The phone format check is not verification of ownership or reachability. Confirm the final client-approved privacy notice accurately describes the mandatory telephone fields and inquiry collection before live launch. Do not silently edit an already accepted privacy version.
