# Hosting Compatibility Proof of Concept
**Version:** 1.0 | **Status:** NOT EXECUTED | **Gate:** required before final technical setup

Target Hostinger plan unselected; do not quote/purchase until exact annual/renewal price, taxes, domain and capability confirmed by client. Use only disposable synthetic data. Ask Hostinger support for any uncertain persistent path/backup limits.

## Checklist
| Test | Procedure | Required evidence | Result |
|---|---|---|---|
| H-01 | Verify web app support, actual plan resource limits, Node version, Next framework preset, Git deploy, HTTPS. Deploy minimal app. | Plan/SKU, pinned versions, HTTPS response, build log. | Pending |
| H-02 | Create isolated MySQL DB; connect through server env, read/write synthetic Arabic record; restart. Confirm version, charset, connections and privileges. | Version, sanitized connection result; persisted row. | Pending |
| H-03 | Run harmless versioned migration on test DB using selected ORM major and supported execution path. | Migration SQL/history; existing row intact. | Pending |
| H-04 | Upload small valid test image to candidate durable storage outside release-managed folders; SHA-256, URL, redeploy and restart. | Matching checksum and working retrieval after both tests; documented location. | Pending |
| H-05 | Modify test CMS content and registration, redeploy later commit. | Same IDs/data and updated UI. | Pending |
| H-06 | Backup DB and asset storage; restore to isolated target. | Counts, representative rows, checksums, restore elapsed time. | Pending |
| H-07 | Confirm required secrets runtime-only; logs, safe health, rate-limit behavior and auth endpoints. | Redacted evidence; unauthorized requests denied. | Pending |
| H-08 | Check separate preview/DB allowance and optional email provider/fees/delivery. | Document actual limitations, quote, conditional scope. | Pending |

Hostinger documents deployment-managed directories being replaced; do not use hbuilds/public_html/.next for dynamic uploads. Verify durable alternatives with H-04/06; migration commands depend on selected actual Prisma major. No production secrets in Git, no real request data in spike.

## Decision
Required gates pass → approve stack and plan in ADRs. Fail → investigate with support and choose validated affordable alternative or pause. Email and hosted preview conditional; local restricted preview is acceptable if isolation holds. Record plan and evidence, never mark success without execution.

Sources: SAD official Hostinger and Prisma documentation links. Refresh provider documentation and checkout before purchase.
