# Sitemap & User Flows
**Version:** 1.0 | **Status:** proposed, not approved UI

## Sitemap
```mermaid
flowchart TD
 A["/ar or /en — Home"] --> B[About]
 A --> C[Courses]
 C --> D[Course detail or expandable card]
 C --> E[Register]
 D --> E
 A --> F[Teachers]
 A --> G[Reviews]
 A --> H[Contact / Inquiry]
 A --> I[Privacy]
 A --> W[WhatsApp click-to-chat]
 H --> W
 E --> I
 J[/admin/login] --> K[Protected dashboard]
 K --> L[Registrations]
 K --> M[Inquiries]
 K --> N[Courses and teachers]
 K --> O[Content, reviews, media]
 K --> P[Settings]
```
Footer: approved official contact, Facebook/Instagram and any configured socials, language and privacy. Admin routes use protected layout; no admin links in public sitemap. Equivalent locale route and theme available on public pages; admin supports both as specified.

## Flow 1 — Browse/register
1. Home → courses → filters (subject, stage, age group) → course CTA.
2. Form opens with selected published course context; general register route has none.
3. Enter approved fields; acknowledge applicable privacy notice; server validates.
4. Success only after stored request; display approved message.
5. Error retains safe input; retry with same request token; no duplicate.
6. No enrollment, account or scheduled appointment is implied.

## Flow 2 — Direct WhatsApp
Visitor presses CTA → official number and approved visitor message open in WhatsApp → visitor manually sends. No form or DB record promised. If WhatsApp inaccessible show alternative configured contact.

## Flow 3 — Inquiry
Contact → name/topic/message plus optional contact numbers → validation and database write → success. No contact number means no promised personal WhatsApp response. Do not silently require a number or collect email.

## Flow 4 — Admin follow-up
Admin login → dashboard → registrations → search/filter/open record → click WhatsApp with personalized template → manually send → explicitly mark contacted. General registration uses generic subject fallback. Opening chat alone does not change status. Inquiry follows same pattern only if contact number exists.

## Flow 5 — Manage content
Admin → relevant module → create/edit draft → validate text/localization/media → preview/confirm publish → public content refreshed. Empty optional sections are hidden. Hide/archive a course rather than break historical lead linkage. Optional prices not displayed unless valid and enabled.

## Flow 6 — Settings
Admin → official contacts/social links/templates → validate → save → updated public CTAs / future personalized messages. Theme selection remains local preference, not site-wide settings.

## Edge states
404 for invalid/unpublished routes; unauthorized/expired session → safe login; empty list/no match; upload error; failed DB save; invalid template; pagination boundaries; Arabic/English and mobile/desktop. All require approved localized copy and accessible interaction.
