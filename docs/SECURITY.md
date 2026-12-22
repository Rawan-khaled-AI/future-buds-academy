# Security & Privacy Implementation Plan
**Version:** 1.0 | **Status:** proposed controls, verification pending | **References:** SRS NFR-05/06, SAD §8

## Trust boundaries
Anonymous browser → public server handlers → DB; admin browser → server session/authorization → private services; server → durable media; user-initiated WhatsApp external client; protected backups. Treat all inbound input as untrusted. Public content and media only when approved/published. Personal lead data remains private.

| Threat | Control | Verify |
|---|---|---|
| Unauthorized admin access / IDOR | Deny-by-default server auth on every read/mutation; explicit DTOs; no public lead list. | Anonymous direct request fails; invalid/expired session fails; no leaked data in HTML/cache. |
| Credential attack | Maintained auth, secure password hashing where used, strong unique credential, throttling, account recovery. | Invalid attempts safe; throttle verified; logout/revoke rejects session. |
| CSRF / session theft | Secure HttpOnly cookies, appropriate SameSite, origin/CSRF safeguards for state changes. HTTPS verified. | Cross-origin mutation denied and headers inspected. |
| XSS / injection | Zod server validation, encoded text, safe URLs, parameterized ORM, no arbitrary HTML, restrictive tested CSP. | Malformed input rejected or harmlessly rendered. |
| Form spam / duplicates | Rate limit, bounded payloads, idempotency tokens, transactional writes. | Duplicate token creates one record; excessive requests get safe response. |
| Unsafe files | Authorized upload, type signature/decode, size/dimension limits, opaque keys, no executable files, reference checks. | Invalid/oversized/ext mismatch rejected; no traversal; safe serving. |
| PII leakage | Minimal fields, no raw data in logs, analytics, public cache, links beyond intentional WhatsApp handoff, source or demos. | Inspect network, client bundle, logs, caches and Git using synthetic data. |
| Data loss | Isolated environments, reviewed migrations, tested DB and media restore, no prod reset. | AT-07 and H-04/H-06 pass. |
| Dependency compromise | Pin versions, lockfile, CI review and security alerts; update via tested releases. | Audit results reviewed and findings triaged. |

## Data lifecycle
Collect only SRS fields; consent wording distinguishes guardian/adult flow after approval. Do not collect birth date/email/location unless future approved scope. Record consent version/time; approved retention and deletion request process before launch, including backup expiry semantics. Limit provider/third-party disclosure to actual approved services; privacy policy must reflect real data processing. Do not make unverified legal compliance claims.

## Operational safeguards
Client owns hosting/domain account; use delegated access and MFA where supported. Separate production/test secrets; never screenshot credentials. Store backup exports encrypted and access-controlled, not Git/public cloud links. Log sanitized request error codes, timestamps and correlation IDs. Document incident response: contain access, preserve minimal evidence, rotate exposed secrets, assess affected data with owner, restore/test and communicate appropriately.

Security review is mandatory pre-release, not certified penetration testing. Record actual limitations.
