# Backup & Recovery Plan
**Version:** 1.0 | **Status:** proposed, RPO/RTO not verified

## Data sets
- MySQL: content, registration/inquiry leads, settings, approved localization, media metadata and operational auth records.
- Durable media: image bytes and stable keys; confirm backup coverage separate from app artifacts.
- Git: source, docs, migrations and lockfile (NOT production data or secrets).
- Infrastructure configuration: protected runbook and secure credential recovery instructions; no secrets in plaintext Git.

## Schedule
Confirm exact Hostinger plan backup frequency, retention, scope and restore controls. Target daily recoverable DB/media backups where supported or agree a viable budget schedule. Pre-migration/release backup. Protect backups with access restrictions and encryption; no public links. Define retention and deletion policy with owner. Offsite copies only through approved secure storage and applicable data handling.

## Restore drill (required H-06)
1. Choose authorized backup snapshot; record timestamp, DB/media coverage and expected counts.
2. Provision isolated target, not production; restore DB and media to matching snapshot or reconcile references.
3. Verify schema/migrations, representative records, IDs/counts, approved image checksums and functioning app using isolated configuration.
4. Record restore duration, data gap, discrepancies and actual achievable RPO/RTO. Clear test restores securely after drill according to policy.
5. If any required data or asset cannot be restored, block production until corrected.

## Incident
Assess impact and stop destructive writes if needed; preserve logs without personal data. Client owner authorizes restore; evaluate writes since backup and reconcile instead of blindly overwriting them. Restore in isolation first, validate, then controlled cutover. Rotate affected credentials if compromised. Document incident and regression tests.

## Record
Backup ID/time | source | retention | covered datasets | access owner | restore result | RPO observed | RTO observed | follow-up.
