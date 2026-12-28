# Registration and admin entry final review
Questionnaire source defines five stages: foundation (KG1/KG2), primary
(grades 1–6), middle (7–9), secondary (10–12), and university (no fixed grade).
The reviewed catalogue already contains these 14 grades. A general request
shows all active stages and their dependent active grades. Course-specific
requests deliberately restrict stages/grades to valid published course
associations; switching to general registration clears course/stage/grade
without altering entered name, contact details or notes. University has a
disabled not-applicable grade field; the server accepts null only where no
active grade is required. No database schema or validation change.

The redesigned registration groups student details, contact details, privacy
and consent. The existing request contract, idempotency, consent text and
submission locks remain. Admin login uses the existing protected login route;
only a link was added. Footer hours are hidden; contact page data is unchanged.
The actual user's MariaDB and browser still require verification.

After extracting: lint, typecheck, unit tests, database tests, audit, build,
isolated HTTP E2E. Run npm start and in another terminal
`node scripts/check-registration-taxonomy.mjs` and
`node scripts/release-smoke-local.mjs`. If taxonomy verification fails, first
stop and inspect. The optional local-only `node scripts/repair-registration-taxonomy.mjs --preview`
shows missing stages/grades; apply only after a verified backup and review
using `--apply`. It creates missing approved entries only and aborts on
inactive/ambiguous records. It never modifies courses, existing IDs,
registrations, permissions or consent configuration.

Manual checks: all 5 stages and each grade dropdown in both languages,
university with no fixed grade, course-specific restrictions and general
switch, validation/consent, synthetic submission and dashboard follow-up,
admin login/logout and anonymous denial, inquiry, mobile/desktop, all themes,
header, footer and animations. Use no real data or actual WhatsApp sends.
Final Lighthouse on production build; keep local indexing disabled. Commit
only after success and review staged content for secrets/personal data.
