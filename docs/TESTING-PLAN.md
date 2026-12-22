# Testing & Acceptance Plan
**Version:** 1.0 | **Status:** NOT EXECUTED

Use isolated synthetic records; no real student data. Use unit, integration (real isolated MySQL), Playwright E2E, manual browser/WhatsApp checks and deployment validation. Store sanitized test evidence in release notes.

| ID | SRS trace | Test scenario | Expected result |
|---|---|---|---|
| T-01 | AT-01 | Each public route, both locales, navigation | Approved content, valid links, correct direction; no broken section. |
| T-02 | FR-PUB-03–05 | Course filters/search/clear/no match, hidden/draft, null price | Correct published results; price only when valid/enabled. |
| T-03 | FR-PUB-06–10 | Teacher, review, social data absent/present | Approved content only; no blank labels/fake links. |
| T-04 | FR-PUB-11/ADM-13/NFR-15 | Light/dark/system, reload, device preference, locale switch | Correct persisted theme, no visible wrong-theme flash, contrast and usable forms. |
| T-05 | AT-02 | General registration; approved course CTA; required/optional fields | Correct DB record, no invented course, success only after save. |
| T-06 | FR-REG-02/05/06 | Invalid stage-grade, malformed phone, missing consent, duplicate token, DB failure | Reject or one valid record; no false success. |
| T-07 | AT-03 | Inquiry with WhatsApp and without optional contacts | Valid record in both cases; no promise of impossible follow-up. |
| T-08 | AT-04 | Public/admin WhatsApp, localized tokens, course fallback, missing number | Correct prefill; manual send; no implicit Contacted. Use safe test destination only. |
| T-09 | FR-ADM-01 | Login, invalid credential, logout, expiry, direct API calls | Protected operations inaccessible without authorization. |
| T-10 | AT-05 | CMS CRUD, publish/archive, translation visibility, update templates | Correct persisted content; private/draft not public; history retained. |
| T-11 | FR-ADM-06 | Good/invalid/oversized image, reference-safe removal | Valid asset safe; invalid rejected; referenced image preserved. |
| T-12 | FR-ADM-08/09/11 | Search/status filter/pagination, explicit contact action, audit | Correct results, minimal audit info, no PII in logs. |
| T-13 | AT-06 | 320/375/390/768/1280+ px, RTL/LTR and themes | No horizontal overflow; keyboard access, readable contrast/errors, reduced motion. |
| T-14 | NFR-04 | Metadata, hreflang, canonical, sitemap, robots, admin index exclusion | Equivalent localized URLs, no private routes/records in indexable content. |
| T-15 | NFR-03/09 | Lighthouse mobile, course list, bounded admin queries | Report actual metrics; aim SRS targets under reproducible conditions. |
| T-16 | NFR-05/06 | Abuse tests, unsafe URL/text, private cache/data, secrets inspection | No private leakage, validates/rate limits safely. |
| T-17 | AT-07 | H-01–H-07, restart/redeploy and restore | DB rows and image checksums preserved; recovery proven. |
| T-18 | AT-08 | Optional approved email success/failure | Registration remains saved when notification fails. Otherwise deferred. |
| T-19 | AT-09 | Client UAT with approved content and actual admin flows | Written approval; known limitations disclosed. |

## Execution order
Unit → integration → browser tests → manual QA → hosting/release drill → UAT → production smoke. CI uses lockfile, lint, strict typecheck, tests and build. No production destructive testing.

## Defect policy
P0 release blocker: private data exposure, lost/duplicated requests, broken auth, unrecoverable media/DB, failed required user path. P1 major: broken locale/theme/responsive or management flow. P2 minor visual issue: disclose and obtain acceptance if deferring. All P0/P1 affecting mandatory scope resolved before launch. No report claims tests executed yet.

## Evidence template
Test ID | build commit | environment | device/browser | expected | actual | pass/fail/blocked | evidence | issue/fix | retest date.
