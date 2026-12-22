# Database Design & Logical ERD
**Version:** 1.0 | **Status:** proposed logical schema, not a migration | **References:** SRS §§5–7; SAD §§5–7; ADR-002/003

## 1. Design principles
MySQL/InnoDB, utf8mb4, foreign keys, stable identifiers, UTC timestamps and explicit constraints. A lead is not a student account. Use nullable values only for genuinely optional input. Do not store real data in seed files. Exact Prisma types and migrations follow hosting validation. IDs may be UUID/CUID or another stable type consistently supported by the selected ORM; verify index/size implications. Do not lock in a DB vendor version before H-02.

## 2. Entity relationships
```mermaid
erDiagram
  EDUCATION_STAGE ||--o{ GRADE : contains
  COURSE ||--o{ COURSE_TRANSLATION : localizes
  COURSE ||--o{ COURSE_SUBJECT : classified
  SUBJECT ||--o{ COURSE_SUBJECT : classifies
  COURSE ||--o{ COURSE_STAGE : targets
  EDUCATION_STAGE ||--o{ COURSE_STAGE : targets
  COURSE ||--o{ COURSE_GRADE : applicable
  GRADE ||--o{ COURSE_GRADE : applicable
  COURSE ||--o{ COURSE_TEACHER : taught_by
  TEACHER ||--o{ COURSE_TEACHER : teaches
  TEACHER ||--o{ TEACHER_TRANSLATION : localizes
  EDUCATION_STAGE ||--o{ REGISTRATION : belongs_to
  GRADE o|--o{ REGISTRATION : optionally_applicable
  COURSE o|--o{ REGISTRATION : selected_context
  MEDIA o|--o{ COURSE : illustrates
  MEDIA o|--o{ TEACHER : portrays
  TESTIMONIAL ||--o{ TESTIMONIAL_TRANSLATION : localizes
  PAGE_BLOCK ||--o{ PAGE_BLOCK_TRANSLATION : localizes
  PAGE_BLOCK o|--o{ MEDIA_REFERENCE : uses
  MEDIA ||--o{ MEDIA_REFERENCE : referenced
  ADMIN_USER ||--o{ AUDIT_EVENT : performs
```
Inquiry, SiteSetting, SocialLink, MessageTemplate and RateLimitBucket are independent logical entities; auth session records depend on chosen auth strategy.

## 3. Logical data dictionary
| Entity | Key fields (logical) | Rules |
|---|---|---|
| AdminUser | id, unique login identifier, passwordHash if credentials, active, timestamps | No public create; never return hash; admin account access managed securely. |
| EducationStage | id, code, nameAr/En, order, active | Unique code; archive referenced stages. |
| Grade | id, stageId, code, nameAr/En, order, active | Unique stage+code; verify grade belongs to selected stage. University representation TBD. |
| Subject | id, code, nameAr/En, active | Unique code, archived instead of deleting referenced values. |
| Course | id, status, price nullable decimal, currency nullable, showPrice, imageId nullable, ageMin/Max nullable, order, timestamps | Only show price when flag + valid amount + currency; age range consistent; archived courses never public. |
| CourseTranslation | courseId, locale, slug, title, description, durationText, scheduleText | Unique course+locale, unique locale+slug. Required display fields validated before publishing. |
| CourseSubject / CourseStage / CourseGrade | courseId and corresponding taxonomy ID | Composite key; grades must match at least one selected stage. Avoid redundant contradictory taxonomy. |
| Teacher | id, imageId nullable, status, order, timestamps | No fabricated data; archive or unlink carefully. |
| TeacherTranslation | teacherId, locale, name, specialization, bio, qualifications, experienceText | Unique teacher+locale; optional labels omitted in public UI. |
| CourseTeacher | courseId, teacherId | Composite key; supports teacher assigned to many courses if needed. |
| Testimonial | id, approvedFirstName nullable, status, order, timestamps | Publish only with approved permission; no unapproved identity. |
| TestimonialTranslation | testimonialId, locale, text | Unique testimonial+locale; approved translation. |
| PageBlock | id, pageKey, blockKey, enabled, order, timestamps | Unique page+block; keys allowlisted by code; no arbitrary script or layout editor. |
| PageBlockTranslation | blockId, locale, heading, text, optional structured CTA data | Unique block+locale; content schema validated; do not store raw executable markup. |
| Media | id, opaque unique storageKey, driver, MIME, bytes, width, height, altAr/En, createdAt | Approved raster image; driver metadata not public path. |
| MediaReference | mediaId, blockId, slot | Unique block+slot; verify all course/teacher/page/settings references before deletion. |
| Registration | id, unique requestToken, studentName, age or ageGroup, stageId, gradeId nullable only where applicable, guardianName nullable, guardianPhone nullable, whatsappPhone, courseId nullable, courseLabelSnapshot nullable, gradeLabelSnapshot, subjectLabelSnapshot nullable, consentVersion, consentAt, status, createdAt, updatedAt | New by default. General request has no invented subject. Use approved fields only. Historical context persists across course edits; no unique constraint on phone. |
| Inquiry | id, unique requestToken, name, topic, message, phone nullable, whatsappPhone nullable, status, timestamps | Name/topic/message required; contact fields optional per SRS. No email. |
| SiteSetting | singleton ID or allowlisted key, validated structured value, timestamps | Academy name, official contacts, hours and authorized public config; never store infrastructure secrets here. |
| SocialLink | id, platform, URL, enabled, order | Validate allowed schemes; hide unconfigured links. |
| MessageTemplate | id, purpose, locale, content, updatedAt | Unique purpose+locale; placeholder allowlist, generic fallback; separate public vs admin messages. |
| AuditEvent | id, actorId, action, entityType, entityId, createdAt, optional safe metadata | Avoid names/phones/messages/passwords. Restrict access. |
| RateLimitBucket | keyHash, scope, windowStart, count, expiry | Bounded transient records; select implementation after abuse/privacy design, purge expired records. |

Proposed shared enums: ContentStatus (DRAFT, PUBLISHED, ARCHIVED); RequestStatus (NEW, CONTACTED); Locale (ar, en); MessagePurpose (PUBLIC_CONTACT, REGISTRATION_FOLLOWUP, INQUIRY_FOLLOWUP). Do not introduce extra status flow or unresolved registration fields without SRS update.

## 4. Integrity, indexes and transactions
- Unique constraints for translations, slugs, relation pairs and idempotency tokens.
- Index registration/inquiry by (status, createdAt, id), plus bounded lookup as measured. Do not add indexes indiscriminately; validate query plans. Name partial-match searches may require separate strategy as traffic grows.
- Index publication status/order; taxonomy junction tables support filtering by stage/subject/grade.
- Registration writes transactionally validate current public course and context, insert consent/status/snapshots, return safe acknowledgment. Concurrent repeated token must not duplicate.
- A course or taxonomy record referenced by a lead must be archived or protected from destructive deletion. Keep label snapshots even if wording changes.
- Admin content updates commit DB first, then invalidate public caches. Do not perform slow file/network operations inside DB transactions.
- Media: store valid file and metadata, then link; compensate failures; restrict deletion when references remain; schedule reviewed orphan cleanup.
- Personal data deletion/retention handled by authorized workflow and documented backup retention; no broad cascading deletion of historical requests.
- Monetary values use DECIMAL or integer minor units; no floats; currency validated when price visible.

## 5. Validation and seed
Database constraints are a second layer; server schemas enforce lengths, locale, stage/grade mapping, consent and URLs. Exact length/size limits approved in design and abuse protection. Synthetic fixtures: fake stages, one course per category, teacher, review, 2 leads and inquiries; never seed production with test records. Initial production content is imported only after client approval.

## 6. Before physical schema
- Confirm official stage/grade choices and age representation, especially adult university learners.
- Confirm Hostinger actual MySQL/MariaDB version, privileges, pool limits, maximum packet/database storage and restore support.
- Confirm durable media adapter and provider path.
- Confirm password/session strategy and required auth tables.
- Review translation, archive and deletion behavior; freeze approved field contract.
- Draft schema.prisma and migration in local/test DB; inspect SQL, validate against H-03; do not execute production migration yet.
