# Project Backlog & Delivery Plan
**Version:** 1.0 | **Status:** planning (estimates, not a promise)

Priority: P0 release-critical, P1 supporting quality, C conditional. Keep each implementation task small and testable; estimates are approximate developer days. Client approval and hosting procurement can extend the two-week target.

| ID | Task | Priority | Dependency | Done when |
|---|---|---|---|---|
| PL-01 | Requirements & SAD baseline | P0 | SRS | Current docs reviewed and committed. |
| PL-02 | ADR / ERD / flows review | P0 | PL-01 | Logical design and unresolved decisions recorded. |
| PL-03 | Hosting proof of concept | P0 | PL-02, plan access | H-01–H-07 pass or approved compatible solution selected. |
| DS-01 | Brand assets / palettes / fonts | P0 | Client assets | Both themes/accessibility and approved visual direction. |
| DS-02 | Public and admin wireframes | P0 | DS-01 | Client approves content layout, responsive flows. |
| EN-01 | Next.js repo setup, scripts, env, LF conventions | P0 | PL-03 | Reproducible install/build; no secrets; CI checks. |
| EN-02 | Database schema, initial migration, synthetic fixtures | P0 | PL-02/03 | Real test DB migration passes; constraints tested. |
| EN-03 | Localization + semantic tokens + theme | P0 | EN-01, DS-01 | Locale, direction, theme persistence and contrast checks. |
| EN-04 | Auth, permissions and protected admin shell | P0 | EN-01/02 | Unauthorized reads/writes denied; login/logout verified. |
| F-01 | Public Home/About + settings/navigation | P0 | EN-03, DS-02 | Approved content responsive, links correct. |
| F-02 | Courses taxonomy, public filters and admin CRUD | P0 | EN-02/04 | Publish/hide/optional price + correct locale filtering. |
| F-03 | Teachers and testimonials | P0 | EN-04 | CRUD and published-only approved content. |
| F-04 | Media upload lifecycle | P0 | H-04/H-06, EN-04 | Validation, reference safety and persistence. |
| F-05 | Registration vertical slice | P0 | EN-02, F-02 | General/selected course writes, consent, duplicate protection, admin list. |
| F-06 | Contact and inquiry vertical slice | P0 | EN-02/04 | Required/optional validation; safe admin follow-up. |
| F-07 | WhatsApp templates and follow-up | P0 | F-05/06 | Both directions, valid numbers, fallback, manual status. |
| F-08 | Structured page CMS and social/settings | P0 | EN-04/F-04 | Approved bilingual edits refresh public content. |
| F-09 | Admin overview/search/pagination/audit | P0 | F-02–08 | Real data and protected read/write flows. |
| Q-01 | SEO, responsive, accessibility, performance | P0 | Public features | AT-01/06 verified, measured baseline documented. |
| Q-02 | Security and backup drills | P0 | Feature completion | AT-05/07 incl. restore and redeploy. |
| Q-03 | End-to-end regression / UAT | P0 | Q-01/02 | Client review, blocking defects resolved. |
| OP-01 | Email notification | C | Explicit scope, provider, destination | AT-08 passes; otherwise deferred. |
| OP-02 | Production release | P0 | Q-03 | Reviewed commit, safe migration, smoke checks, rollback readiness. |
| OP-03 | Admin guide and handover | P0 | OP-02 | Actual screenshots/guide, account ownership and recovery instructions. |
| OP-04 | Portfolio case study | P1 | Client consent | Sanitized visuals, no student data or credentials. |

## Schedule (target, assuming rapid approvals)
Days 1–2: design documents, proof of concept, project bootstrap. Days 3–4: brand and UI approval; schema/auth foundation in parallel with approved planning. Days 5–8: shared UI and public/content modules. Days 9–11: registration, inquiries, admin and WhatsApp. Days 12–13: integration, accessibility, security, restore and UAT. Day 14: approved release/handover. No date guarantee until assets, hosting and feasibility are confirmed.

## Working agreement
Feature branches and focused commits, CI checks, no production tests with real students. Each task requires code review/self-review, validation, error/loading states, relevant automated tests, and documentation update. Do not add paid services or unapproved fields. If target is infeasible, communicate early, reduce optional scope or extend schedule; never drop security/recovery.
