# Future Buds Academy — Engineering Documentation

**Baseline:** 2026-12-22 | **Owner:** Rawan Khaled | **Status:** planning, not production approval

This directory holds the product and engineering baseline for the first release. Read in order:

| Document | Purpose | Status |
|---|---|---|
| SRS-v1.0.md | Requirements, scope, acceptance criteria | Baseline; outstanding approvals recorded |
| SAD-v1.0.md | System architecture | Proposed; hosting gates pending |
| adr/README.md | Decisions and alternatives | Proposed/accepted at planning level |
| DATABASE-DESIGN.md | Logical ERD and field/constraint specification | Review before creating migrations |
| SITEMAP-USER-FLOWS.md | Public routes, admin navigation, journeys | Proposed; UI approval pending |
| PROJECT-BACKLOG.md | Priorities, dependencies and acceptance criteria | Planning |
| HOSTING-VALIDATION.md | Disposable compatibility proof of concept | Not executed |
| DESIGN-SYSTEM.md | UI tokens and design approval checklist | Logo/palettes/images pending |
| SECURITY.md | Threat model and security acceptance | Not tested |
| TESTING-PLAN.md | Requirements-to-tests matrix | Not executed |
| DEPLOYMENT.md | Release and rollback runbook | Hosting gate pending |
| BACKUP-RECOVERY.md | Recovery plan and drill | Not executed |
| ADMIN-USER-GUIDE.md | Handover outline | Finalize against implemented UI |

## Rules
- Do not store client questionnaire, actual student records, passwords or database credentials in Git.
- Keep the repository private. Do not commit unapproved public assets or publish fictitious content.
- Update SRS and relevant ADR when requirements change. SRS is authoritative for scope, SAD for architecture.
- Use synthetic test data; write actual evidence beside test IDs after execution. Do not mark tests passed based on this document.
- Freeze release versions only after hosting proof of concept. Final admin guide and visual design require actual implementation and approval.

## Gate sequence
Requirements baseline → hosting proof of concept and DB review → design approval → development setup → tested vertical slices → staging/client acceptance → release/restore checks → handover.
