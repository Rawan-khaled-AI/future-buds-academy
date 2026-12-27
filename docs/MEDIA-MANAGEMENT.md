# Durable media management

## Architecture decision (ADR-003 implementation)

The approved scope is a small bilingual informational site with course, teacher,
branding and page images. No video/file hosting, student uploads or unapproved
assets. The prior ADR allowed a bounded database BLOB fallback if the actual
hosting persistent-directory contract was not verified. We choose that
fallback for this project, subject to the release gates below.

A new **MediaPayload** table stores only optimized WebP bytes and SHA-256.
Existing Media metadata remains separate; existing references are unchanged.
A new **MediaStorageState** singleton row holds the logo relation and
serializes media mutations using SELECT ... FOR UPDATE. Image binary, metadata
and audit event are written atomically; FK cascade removes the associated
payload only when an unused media record is intentionally deleted. No files
are written to public/, .next/, temporary upload directories, deployment
artifacts, or separate storage providers. Normal Git deploys replace code,
not the dedicated database. This is not protection against deletion of the
database itself, destructive migrations, loss of backups or provider outage.

The app-level media budget is 100 MiB of optimized bytes and 500 images,
whichever is reached first. This is deliberately conservative, independent
of the actual hosting plan limits. No automatic eviction; admin must detach
and explicitly delete unused images. Actual DB usage may exceed the byte
budget due to indexes/row overhead/other application records. Monitor
provider usage and backup size. Large volumes should move to approved object
storage in a future migration, not increase limits blindly.

## Schema and dependency

The migration 20261227200000_durable_media creates only two tables and a
singleton row. It neither resets nor rewrites the existing schema/data.
Run scripts/prepare-media-schema.mjs from the project root to append the
two models and new Media relations without replacing the existing schema
(especially custom Prisma generator settings). Review git diff, then validate,
generate and apply via the existing local-only guard script. Never run
migrate reset, db push --force-reset or edit the previously applied migration.
Commit the additive migration and changed schema, not generated files.

Install sharp@0.35.6 as a production dependency. Native prebuilt binaries
and package installation must work in the actual Linux build environment.
No new env variables or auth/DB secrets. Keep existing package overrides,
lockfile and Node/npm versions. The app uses Node runtime, not Edge.

## Security and quality

- Existing active-admin guard on all list/upload/preview/mutation endpoints.
- Same-origin changes only; strict query and JSON contracts.
- Only genuine JPEG, PNG and WebP signatures whose decoded formats agree with
  the declared MIME. SVG, GIF, PDFs, video and other uploads denied.
- 8 MiB streamed input cap; max 12 million source pixels, max side 6000.
  Multi-frame images reported by the decoder are rejected; original files are
  never served. The optimized output is a single static image.
- Sharp decodes, auto-orients, downsizes (longest side <=1920), re-encodes
  WebP, keeps alpha, drops original EXIF/GPS/ICC/comments. Falls back to lower
  resolution/quality if needed; output <=600 KiB. Upload rejected otherwise.
- One simultaneous upload/decode per Node process; bounded encoding timeout;
  singleton DB lock enforces storage quota across app processes.
- Server-generated opaque UUID storage key; no path, URL fetch, original
  filename, user-chosen disk paths, or original data exposure.
- Both Arabic and English approved alt texts required before attaching.
  Decorative UI can render alt="" when appropriate without changing the
  stored descriptive text. Client still must approve assets and descriptions.
- Public only when referenced by a published eligible course, published
  teacher, enabled page block, or explicitly assigned as logo.
  Draft/orphan/archive-only media is admin-preview only.
- Serve only fixed image/webp with nosniff, same-origin resource policy,
  no-referrer, no-store. Check data length and SHA-256 at retrieval.
  No-store avoids stale public visibility after archive/detach; do NOT use
  Next image optimizer/shared CDN cache for these revocable URLs. Use
  already-optimized image via next/image unoptimized or img and explicit
  dimensions, responsive layouts/lazy loading as appropriate.
- All reference edits, metadata updates, uploads and deletes are audited
  without image bytes or private metadata in logs. No automatic publication.
- Database quota prevents unbounded growth but is not a full DDoS defense.
  Strict file validation and re-encoding reduce attack surface, not a guarantee
  against decoder vulnerabilities; maintain sharp/libvips updates.

## API contract for Admin Dashboard

All examples illustrative. No sample image or brand content is seeded.

GET /api/admin/media?page=1&limit=20 => {items,total,usage}; list returns
metadata, not binary. Each item includes id, storageKey, dimensions, size,
altAr/En, reference counts. Authenticated preview GET /api/admin/media/{id}
returns image bytes. Admin UI must use same-origin URL and avoid optimizer.

POST /api/admin/media
- Body is raw File/Blob, NOT multipart or base64.
- Content-Type is explicit image/jpeg, image/png or image/webp.
- X-Media-Approved: true only after admin confirms client permission.
- Browser automatically supplies Origin. Response 201 {ok:true,item}.
- Example frontend fetch(path,{method:"POST",headers:{"Content-Type":file.type,
  "X-Media-Approved":"true"},body:file}).
- If approval is uncertain, do not upload. Alt text is saved separately below.

POST /api/admin/media/{id}, application/json:
- {"action":"alt","altAr":"وصف معتمد","altEn":"Approved description"}
- {"action":"attach","target":"teacher","targetId":"teacher-id"}
- {"action":"attach","target":"course","targetId":"course-id"}
- {"action":"attach","target":"page","targetId":"block-id","slot":"image"}
  Slot defaults to image; gallery-1 through gallery-6 are allowed. Semantic
  content slots only; no final presentation layout approved.
- {"action":"attach","target":"logo"} replaces current logo.
- {"action":"detach","target":"teacher","targetId":"teacher-id"} (same for
  course/page/logo; only detaches if the named image still owns that relation).
- {"action":"delete","confirmed":true} only if no references, including drafts,
  archived entries, and logo. Explicit UI confirmation required. Replacement
  does not delete old image. Keep old assets until intentionally removed.

HTTP 401 unauthenticated, 403 wrong origin, 400 invalid image/body, 409 quota
or reference conflict, 429 concurrent upload. Unknown image IDs return 404.
The front end must distinguish failure from success; no optimistic publication.

## Public API

GET /api/public/media/brand?locale=ar => {logo:null} until logo assigned,
otherwise {logo:{url,width,height,alt}}. English uses approved altEn.
Course/teacher public DTOs add image:null or the same image descriptor;
page DTOs add images:[] or descriptors with slot. No binary in content JSON.
GET /api/media/{storageKey} returns optimized bytes only if public eligibility
still holds. Missing/ineligible key returns 404. No personal/student images
are required or authorized within this feature.

## Local checks and production release gates

Run existing lint/typecheck/unit/integration/build/audit checks. The local
integration fixture generates only a synthetic test image and synthetic
admin/teacher and cleans its own records. It verifies request authorization,
actual bytes/checksum, optimized WebP, draft protection, public projection,
reconnect durability, archive/attachment/deletion and audit. It never overwrites
an existing logo. Database integration needs real local MariaDB; not run on
production. On empty DB brand is null and anonymous list is 401.

Before purchasing/launching confirm chosen Hostinger plan supports Node 24,
required native sharp binaries, database connection and migrations/privileges,
actual storage and max_allowed_packet comfortably above 600 KiB plus transport
overhead (target >=4 MiB), resources and backups. Check database capacity for
content/requests/media, not just the media quota. On staging:
1. Apply additive migration to dedicated staging DB and upload synthetic image.
2. Attach to a synthetic enabled entity and record URL and SHA-256 of response.
3. Restart and redeploy application from Git WITHOUT resetting DB.
4. Verify same URL/checksum, public content and request records.
5. Back up DB including binary data; restore into isolated DB and verify
   sample media and registrations and checksums. Agree retention/recovery
   goals with client. Remove staging fixtures before production.
6. Verify performance/mobile and image quality (especially logo small text)
   with actual client-approved photos; final SEO/accessibility tests.

If actual hosting gates fail, stop before production and review storage
strategy/budget; no silent filesystem fallback. Document verified results in
HOSTING-VALIDATION and update the ADR after real release verification.
